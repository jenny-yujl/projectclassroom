#!/usr/bin/env node
/**
 * gen-license.js - 命令行授权生成工具
 * 
 * 用法：
 *   node scripts/gen-license.js <机器码> <客户名称> [有效期]
 * 
 * 示例：
 *   node scripts/gen-license.js ABCD-1234-EFGH-5678 "XX公司"
 *   node scripts/gen-license.js ABCD-1234-EFGH-5678 "XX公司" 2025-12-31
 * 
 * ⚠️ 此文件不要给客户！
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

// ============================================
// TODO: 修改这里 - 必须与 license.ts 中的密钥一致！
// ============================================
const LICENSE_SECRET = 'YOUR_SECRET_KEY_CHANGE_THIS';

function encryptLicense(data) {
    const json = JSON.stringify(data);
    const iv = crypto.randomBytes(16);
    const key = crypto.scryptSync(LICENSE_SECRET, 'salt', 32);
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    let encrypted = cipher.update(json, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
}

function main() {
    const args = process.argv.slice(2);
    
    if (args.length < 2) {
        console.log(`
用法：node scripts/gen-license.js <机器码> <客户名称> [有效期]

参数：
  机器码    格式 XXXX-XXXX-XXXX-XXXX
  客户名称  客户/公司名称
  有效期    可选，默认"永久"，或 YYYY-MM-DD

示例：
  node scripts/gen-license.js ABCD-1234-EFGH-5678 "XX公司"
  node scripts/gen-license.js ABCD-1234-EFGH-5678 "XX公司" 2025-12-31
`);
        process.exit(1);
    }

    const [machineCode, customerName, expireDate = '永久'] = args;

    if (!/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/i.test(machineCode)) {
        console.error('错误：机器码格式不正确');
        process.exit(1);
    }

    const licenseInfo = {
        machineCode: machineCode.toUpperCase(),
        expireDate,
        customerName,
        licenseId: `LIC-${Date.now().toString(36).toUpperCase()}`,
        issueDate: new Date().toISOString().split('T')[0]
    };

    const encrypted = encryptLicense(licenseInfo);

    const outputDir = path.join(process.cwd(), 'licenses');
    fs.mkdirSync(outputDir, { recursive: true });
    fs.writeFileSync(path.join(outputDir, 'license.key'), encrypted);

    console.log(`
========================================
  授权文件生成成功！
========================================
客户: ${customerName}
机器码: ${machineCode.toUpperCase()}
有效期: ${expireDate}
文件: licenses/license.key
========================================
`);
}

main();
