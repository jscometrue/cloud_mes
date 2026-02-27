/**
 * WebAuthn 지문 인식 모듈
 * - 지문 등록, 지문 인식 테스트, 지문 로그인
 */
window.MES_WebAuthn = (function () {
  'use strict';

  function getRpId() {
    var h = window.location.hostname || 'localhost';
    if (h === '' || h === '127.0.0.1') return 'localhost';
    return h;
  }

  function randomChallenge() {
    return crypto.getRandomValues(new Uint8Array(32));
  }

  function base64urlEncode(buf) {
    var bin = String.fromCharCode.apply(null, new Uint8Array(buf));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64urlDecode(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    return Uint8Array.from(atob(str), function (c) { return c.charCodeAt(0); });
  }

  function isSupported() {
    return !!(window.PublicKeyCredential && navigator.credentials);
  }

  function isSecureContext() {
    return window.isSecureContext;
  }

  var MAX_CREDENTIALS_PER_USER = 3;

  /**
   * 지문 등록 (WebAuthn credential 생성, 사용자당 최대 3개)
   * @param {string} userId - 사용자 ID
   * @param {string} displayName - 표시명
   * @returns {Promise<{ success: boolean, message?: string }>}
   */
  function registerCredential(userId, displayName) {
    if (!isSupported()) return Promise.resolve({ success: false, message: '이 브라우저는 지문 인식을 지원하지 않습니다.' });
    if (!isSecureContext()) return Promise.resolve({ success: false, message: '지문 인식은 HTTPS 또는 localhost에서만 사용 가능합니다.' });

    return getCredentialsForUser(userId).then(function (existing) {
      if (existing.length >= MAX_CREDENTIALS_PER_USER) {
        return { success: false, message: '지문은 최대 ' + MAX_CREDENTIALS_PER_USER + '개까지 등록할 수 있습니다. 기존 지문을 삭제한 후 등록하세요.' };
      }

      var rpId = getRpId();
    var challenge = randomChallenge();
    var userIdEncoded = new TextEncoder().encode(userId);

    var options = {
      challenge: challenge,
      rp: { id: rpId, name: 'JSCORP MES' },
      user: {
        id: userIdEncoded,
        name: userId,
        displayName: displayName || userId
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 }
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred'
      },
      timeout: 60000
    };

      return navigator.credentials.create({ publicKey: options })
        .then(function (cred) {
          if (!cred || !cred.rawId) return { success: false, message: '등록에 실패했습니다.' };
          var credentialId = base64urlEncode(cred.rawId);
          return window.MES_DB.put('user_credentials', {
            user_id: userId,
            credential_id: credentialId,
            created_at: new Date().toISOString()
          }).then(function () {
            return { success: true };
          });
        })
        .catch(function (err) {
          if (err.name === 'NotAllowedError') return { success: false, message: '사용자가 등록을 취소했습니다.' };
          return { success: false, message: (err.message || '지문 등록에 실패했습니다.') };
        });
    });
  }

  /**
   * 지문 credential 1건 삭제 (id로)
   * @param {number} id - user_credentials.id
   * @returns {Promise<void>}
   */
  function removeCredentialById(id) {
    return window.MES_DB.remove('user_credentials', id);
  }

  /**
   * 지문 인식 테스트 (등록된 credential으로 인증 시도)
   * @param {string} userId - 사용자 ID
   * @returns {Promise<{ success: boolean, message?: string }>}
   */
  function authenticateCredential(userId) {
    if (!isSupported()) return Promise.resolve({ success: false, message: '이 브라우저는 지문 인식을 지원하지 않습니다.' });
    if (!isSecureContext()) return Promise.resolve({ success: false, message: '지문 인식은 HTTPS 또는 localhost에서만 사용 가능합니다.' });

    return window.MES_DB.getAll('user_credentials').then(function (creds) {
      var userCreds = (creds || []).filter(function (c) { return c.user_id === userId; });
      if (!userCreds.length) return { success: false, message: '등록된 지문이 없습니다. 먼저 지문을 등록하세요.' };

      var allowCredentials = userCreds.map(function (c) {
        return {
          type: 'public-key',
          id: base64urlDecode(c.credential_id)
        };
      });

      var options = {
        challenge: randomChallenge(),
        rpId: getRpId(),
        allowCredentials: allowCredentials,
        userVerification: 'required',
        timeout: 60000
      };

      return navigator.credentials.get({ publicKey: options })
        .then(function (cred) {
          if (!cred) return { success: false, message: '인증에 실패했습니다.' };
          return { success: true };
        })
        .catch(function (err) {
          if (err.name === 'NotAllowedError') return { success: false, message: '사용자가 인증을 취소했습니다.' };
          return { success: false, message: (err.message || '지문 인증에 실패했습니다.') };
        });
    });
  }

  /**
   * 지문 로그인 (인증 성공 시 사용자 정보 반환)
   * @param {string} userId - 사용자 ID
   * @returns {Promise<{ user: object|null, noCredential?: boolean }>} 로그인 성공 시 user, 실패 시 null, noCredential=true면 지문 미등록
   */
  function loginByFingerprint(userId) {
    if (!isSupported() || !isSecureContext()) return Promise.resolve({ user: null });

    return window.MES_DB.getAll('user_credentials').then(function (creds) {
      var userCreds = (creds || []).filter(function (c) { return c.user_id === userId; });
      if (!userCreds.length) return { user: null, noCredential: true };

      var allowCredentials = userCreds.map(function (c) {
        return { type: 'public-key', id: base64urlDecode(c.credential_id) };
      });

      var options = {
        challenge: randomChallenge(),
        rpId: getRpId(),
        allowCredentials: allowCredentials,
        userVerification: 'required',
        timeout: 60000
      };

      return navigator.credentials.get({ publicKey: options })
        .then(function (cred) {
          if (!cred) return { user: null };
          return window.MES_DB.get('users', userId).then(function (u) { return { user: u }; });
        })
        .catch(function () { return { user: null }; });
    });
  }

  /**
   * 사용자의 등록된 지문 credential ID 목록 조회
   * @param {string} userId
   * @returns {Promise<array>}
   */
  function getCredentialsForUser(userId) {
    return window.MES_DB.getAll('user_credentials').then(function (creds) {
      return (creds || []).filter(function (c) { return c.user_id === userId; });
    });
  }

  /**
   * 사용자의 지문 credential 삭제
   * @param {string} userId
   * @returns {Promise}
   */
  function removeCredentialsForUser(userId) {
    return window.MES_DB.getAll('user_credentials').then(function (creds) {
      var toDelete = (creds || []).filter(function (c) { return c.user_id === userId; });
      return toDelete.reduce(function (p, c) {
        return p.then(function () { return window.MES_DB.remove('user_credentials', c.id); });
      }, Promise.resolve());
    });
  }

  return {
    isSupported: isSupported,
    isSecureContext: isSecureContext,
    registerCredential: registerCredential,
    authenticateCredential: authenticateCredential,
    loginByFingerprint: loginByFingerprint,
    getCredentialsForUser: getCredentialsForUser,
    removeCredentialsForUser: removeCredentialsForUser,
    removeCredentialById: removeCredentialById,
    MAX_CREDENTIALS_PER_USER: MAX_CREDENTIALS_PER_USER
  };
})();
