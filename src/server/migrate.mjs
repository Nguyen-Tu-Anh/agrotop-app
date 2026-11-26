import { query } from './db.mjs';
import { assert } from './errors.mjs';

const identities = [
  { table: 'product', column: 'code', index: 'uq_product_code' },
  { table: 'user', column: 'user_name', index: 'uq_user_user_name' },
];

export async function migrateIdentities() {
  // Check all duplicates first. Existing rows are never deleted or rewritten.
  for (const { table, column } of identities) {
    const [{ total }] = await query(`SELECT COUNT(*) AS total FROM (SELECT \`${column}\` FROM \`${table}\` WHERE \`${column}\` IS NOT NULL GROUP BY \`${column}\` HAVING COUNT(*) > 1) duplicates`);
    assert(Number(total) === 0, `${table}.${column} contains duplicate values. Resolve them before migrating.`, 409);
  }
  const changes = [];
  for (const { table, column, index } of identities) {
    const rows = await query('SELECT INDEX_NAME, COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND NON_UNIQUE = 0', [table]);
    const uniqueIndexes = new Map();
    for (const row of rows) uniqueIndexes.set(row.INDEX_NAME, [...(uniqueIndexes.get(row.INDEX_NAME) || []), row.COLUMN_NAME]);
    if ([...uniqueIndexes.values()].some(columns => columns.length === 1 && columns[0] === column)) continue;
    await query(`ALTER TABLE \`${table}\` ADD UNIQUE INDEX \`${index}\` (\`${column}\`)`);
    changes.push(`${table}.${column}`);
  }
  return changes;
}
