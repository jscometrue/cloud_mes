# MES Sample Data (Petrochemical / MDP Industry)

- **Industry:** Petrochemical, MDP (Middle Distillate Product) production
- **Purpose:** Master data and transaction sample for bulk upload and apply in MES program
- **File naming:** English only (for program upload compatibility)

## Code Standard (code_standard.csv)
Standardized code groups and codes for petrochemical MDP industry.

## Master Data (English file names)
| File | Description |
|------|-------------|
| common_code.csv | Common codes (group, code, name, sort, use) |
| item_master.csv | Item master (raw / semi-finished / finished) |
| process_master.csv | Process & work center |
| equipment_master.csv | Equipment master |
| warehouse_master.csv | Warehouse master |
| location_master.csv | Location within warehouse |
| partner_master.csv | Partner (supplier / customer) |
| quality_spec_master.csv | Quality specification (item, spec, UCL/LCL) |
| plant_master.csv | Plant / site |
| bom_master.csv | BOM (parent-child, qty per) |

## Transaction Sample Data
| File | Description |
|------|-------------|
| sales_order.csv | Sales order sample (SO no, item, qty, due date) |
| production_order.csv | Production order sample |
| production_result.csv | Production result / lot sample |
| inspection_result.csv | Inspection result sample |
| warehouse_transaction.csv | In/out transaction sample |

## Upload & Apply
Use **System > File Data Bulk Upload** (`/system/data-upload`) to upload these files at once and apply to the program. Download template from the same menu if column mapping is required.
