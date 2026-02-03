/**
 * generate-license.ts - 授权文件生成工具模板
 * 
 * 使用方法：
 * 1. 复制此文件到 scripts/generate-license.ts
 * 2. 修改 LICENSE_SECRET（必须与 license.ts 一致！）
 * 3. 运行: npx tsx scripts/generate-license.ts
 * 
 * ⚠️ 此文件不要给客户！
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import readline from 'readline';

// ============================================
// TODO: 修改这里 - 必须与 license.ts 中的密钥一致！
// ============================================
const LICENSE_SECRET = 'YOUR_SECRET_KEY_CHANGE_THIS';

interface LicenseInfo {
    machineCode: string;
    expireDate: string;
    customerName: string;
    allowedMachines?: string[];
    licenseId?: string;
    issueDate: string;
}

function encryptLicense(data: LicenseInfo): string {
    const json = JSON.stringify(data);
    const iv = crypto.randomBytes(16);
    const key = crypto.scryptSync(LICENSE_SECRET, 'salt', 32);
    const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
    let encrypted = cipher.update(json, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return iv.toString('hex') + ':' + encrypted;
}

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (prompt: string) => new Promise<string>(r => rl.question(prompt, r));

async function main() {
    console.log('\n========================================');
    console.log('  授权文件生成工具');
    console.log('========================================\n');

    const machineCode = await question('客户机器码 (XXXX-XXXX-XXXX-XXXX): ');
    const customerName = await question('客户名称: ');
    
    console.log('\n有效期: 1.永久  2.指定日期');
    const expireChoice = await question('选择 (1/2): ');
    const expireDate = expireChoice === '1' 
        ? '永久' 
        : await question('过期日期 (YYYY-MM-DD): ');

    console.log('\n额外机器码 (用于迁移，直接回车跳过):');
    const allowedMachines: string[] = [];
    while (true) {
        const extra = await question('  机器码: ');
        if (!extra.trim()) break;
        allowedMachines.push(extra.toUpperCase());
    }

    const licenseInfo: LicenseInfo = {
        machineCode: machineCode.toUpperCase(),
        expireDate,
        customerName,
        allowedMachines: allowedMachines.length > 0 ? allowedMachines : undefined,
        licenseId: `LIC-${Date.now().toString(36).toUpperCase()}`,
        issueDate: new Date().toISOString().split('T')[0]
    };

    const encrypted = encryptLicense(licenseInfo);

    const outputDir = path.join(process.cwd(), 'licenses');
    fs.mkdirSync(outputDir, { recursive: true });
    fs.writeFileSync(path.join(outputDir, 'license.key'), encrypted);

    console.log('\n========================================');
    console.log('  授权文件生成成功！');
    console.log('========================================');
    console.log(`客户: ${customerName}`);
    console.log(`机器码: ${machineCode.toUpperCase()}`);
    console.log(`有效期: ${expireDate}`);
    console.log(`文件: licenses/license.key`);
    console.log('========================================\n');

    rl.close();
}

main();
