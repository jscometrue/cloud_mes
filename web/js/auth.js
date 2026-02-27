/**
 * 로그인/세션: 사용자 인증, 비밀번호 로그인, 지문 인식 로그인
 */
window.MES_Auth = (function () {
  'use strict';
  var SESSION_KEY = 'jscorp_mes_session';

  function getCurrentUser() {
    try {
      var s = sessionStorage.getItem(SESSION_KEY);
      if (s) return JSON.parse(s);
    } catch (e) {}
    return null;
  }

  function setCurrentUser(user) {
    try {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({
        user_id: user.user_id,
        name: user.name || '',
        dept: user.dept || '',
        title: user.title || ''
      }));
    } catch (e) {}
  }

  function clearSession() {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  /**
   * @param {string} userId
   * @param {string} password - 비밀번호 (지문 인식 시 무시)
   * @param {boolean} simpleLogin - true면 비밀번호 검사 생략(지문 인식)
   * @returns {Promise<object|null>} 로그인 성공 시 사용자 객체, 실패 시 null
   */
  function login(userId, password, simpleLogin) {
    if (!userId || !userId.trim()) return Promise.resolve(null);
    return window.MES_DB.get('users', userId.trim()).then(function (user) {
      if (!user) return null;
      if (user.active_yn !== 'Y' && user.active_yn !== '1') return null;
      if (user.locked_yn === 'Y' || user.locked_yn === '1') return null;
      if (!simpleLogin) {
        var pwd = (user.password || '').toString();
        if (pwd !== (password || '').toString()) return null;
      }
      return user;
    }).catch(function () { return null; });
  }

  return {
    getCurrentUser: getCurrentUser,
    setCurrentUser: setCurrentUser,
    clearSession: clearSession,
    login: login
  };
})();
