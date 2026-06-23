# How to Create DynamoDB Tables in AWS Console

This guide walks you through creating DynamoDB tables manually in the AWS Console.

---

## Step-by-Step Instructions

### Step 1: Navigate to DynamoDB

1. Go to [AWS Console](https://console.aws.amazon.com/)
2. Sign in to your account
3. In the search bar at the top, type **"DynamoDB"** and click on it
4. Make sure you're in the correct region (top right corner) - **us-east-1** is recommended

### Step 2: Create Your First Table

1. Click the **"Create table"** button (orange button on the right)
2. Fill in the table details:

   **Table name:**
   ```
   dev_warehouses
   ```
   (Use `dev_` prefix for development tables, `prod_` for production)

   **Partition key:**
   - **Partition key**: `id`
   - **Type**: String

   **Table settings:**
   - ✅ **Use default settings** (checked)
   - OR uncheck and choose:
     - **Capacity mode**: **On-demand** (recommended - pay per request, free tier eligible)
     - OR **Provisioned** with 5 read capacity units and 5 write capacity units (free tier covers 25 units total)

3. Click **"Create table"** at the bottom

### Step 3: Wait for Table Creation

- The table will show as **"Creating"** for a few seconds
- Once ready, status changes to **"Active"**
- You can now add items to the table

---

## Complete Table List

Create these tables one by one (or in batches). For each table:

1. Click **"Create table"**
2. Use the table name below
3. **Partition key**: `id` (String)
4. **Capacity mode**: On-demand
5. Click **"Create table"**

### Development Tables (dev_ prefix)

#### Core Settings (Create these first)
1. `dev_warehouses`
2. `dev_rackhouses`
3. `dev_mash_bills`
4. `dev_internal_spirit_types`
5. `dev_recipes`
6. `dev_product_lines`
7. `dev_product_masters`
8. `dev_mixed_product_masters`
9. `dev_raw_materials`
10. `dev_ttb_material_kinds`
11. `dev_tanks`
12. `dev_fermenters`
13. `dev_whiskey_kinds`
14. `dev_base_tax_rates`
15. `dev_customers`
16. `dev_vendors`
17. `dev_contacts`
18. `dev_dsps`
19. `dev_owners`
20. `dev_linked_distilleries`

#### Production
21. `dev_fermentation_logs`
22. `dev_fermentation_cooks`
23. `dev_fermenter_status`
24. `dev_fermenter_moves`
25. `dev_fermentation_scrap_logs`
26. `dev_distillation_logs`
27. `dev_distillation_runs`

#### Barrels
28. `dev_barrels`
29. `dev_barrel_fill_logs`
30. `dev_barrel_history`
31. `dev_onsite_barrels`
32. `dev_offsite_barrels`
33. `dev_barrel_dumps`
34. `dev_rackhouse_inventory`

#### Starting Inventory
35. `dev_starting_raw_materials`
36. `dev_starting_finished_goods`
37. `dev_starting_tanks`
38. `dev_starting_onsite_barrels`
39. `dev_starting_offsite_barrels`

### Production Tables (prod_ prefix)

**Repeat the same process** for all tables above, but use `prod_` prefix instead of `dev_`:

1. `prod_warehouses`
2. `prod_rackhouses`
3. `prod_mash_bills`
4. ... (and so on for all 39 tables)

---

## Quick Tips

### Creating Multiple Tables Faster

1. **Use multiple browser tabs**: Open DynamoDB in 3-4 tabs
2. **Create tables in parallel**: Start creating different tables in each tab
3. **Copy table settings**: After creating one, use it as a template for the next

### Recommended Order

**Start with these 10 essential tables first:**
1. `dev_warehouses`
2. `dev_mash_bills`
3. `dev_internal_spirit_types`
4. `dev_raw_materials`
5. `dev_fermentation_logs`
6. `dev_distillation_logs`
7. `dev_barrels`
8. `dev_tanks`
9. `dev_customers`
10. `dev_vendors`

Then add the rest as you need them.

---

## Table Settings Summary

For every table:
- **Partition key**: `id` (String)
- **Sort key**: None (leave empty)
- **Capacity mode**: **On-demand** (recommended)
- **Encryption**: Default (AWS owned keys)
- **Point-in-time recovery**: Optional (adds cost)
- **Tags**: Optional (for organization)

---

## Verification

After creating a table:

1. Click on the table name in the list
2. You should see:
   - **Status**: Active
   - **Partition key**: id (String)
   - **Capacity mode**: On-demand
3. Click **"Explore table items"** to see the empty table

---

## Cost Estimate

**Free Tier:**
- 25 GB storage (across all tables)
- 25 read/write capacity units per month
- On-demand mode: 2.5 million read requests and 1.25 million write requests per month

**For 40 tables:**
- Storage: ~1-2 GB (well within free tier)
- Requests: Depends on usage, but likely within free tier for development

---

## Troubleshooting

### "Table already exists"
- The table name is already taken
- Either delete the existing table or use a different name
- Check if you're in the correct AWS region

### "Insufficient permissions"
- Your IAM user needs `dynamodb:CreateTable` permission
- Contact your AWS administrator or add the permission

### Table creation is slow
- Normal - takes 10-30 seconds per table
- You can create multiple tables in parallel using browser tabs

---

## Next Steps

After creating tables:
1. ✅ Verify all tables show as "Active"
2. ✅ Test your application connection
3. ✅ Start adding data through your app

