/**
 * license.ts - 授权验证模块模板
 * 
 * 使用方法：
 * 1. 复制此文件到 api/utils/license.ts
 * 2. 修改 LICENSE_SECRET 为你自己的密钥
 */
import crypto from 'crypto';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

// ============================================
// TODO: 修改这里 - 使用你自己的密钥！
// ============================================
const LICENSE_SECRET = 'YOUR_SECRET_KEY_CHANGE_THIS';

export interface LicenseInfo {
    machineCode: string;
    expireDate: string;
    customerName: string;
    issueDate: string;
    allowedMachines?: string[];
    licenseId?: string;
}

/**
 * 获取机器码
 */
export function getMachineCode(): string {
    const components: string[] = [];

    // MAC 地址
    const networkInterfaces = os.networkInterfaces();
    for (const interfaces of Object.values(networkInterfaces)) {
        if (!interfaces) continue;
        for (const iface of interfaces) {
            if (!iface.internal && iface.mac && iface.mac !== '00:00:00:00:00:00') {
                components.push(iface.mac);
                break;
            }
        }
        if (components.length > 0) break;
    }

    // CPU
    const cpus = os.cpus();
    if (cpus.length > 0) components.push(cpus[0].model);

    // 主机名
    components.push(os.hostname());

    // Windows 硬盘序列号
    if (process.platform === 'win32') {
        try {
            const result = execSync('wmic diskdrive get serialnumber', {
                encoding: 'utf8', timeout: 5000, windowsHide: true
            });
            const serial = result.split('\n')[1]?.trim();
            if (serial) components.push(serial);
        } catch {}
    }

    const hash = crypto.createHash('md5')
        .update(components.join('|'))
        .digest('hex')
        .toUpperCase();

    return `${hash.slice(0,4)}-${hash.slice(4,8)}-${hash.slice(8,12)}-${hash.slice(12,16)}`;
}

/**
 * 解密授权文件
 */
function decryptLicense(encrypted: string): LicenseInfo | null {
    try {
        const [ivHex, data] = encrypted.split(':');
        const iv = Buffer.from(ivHex, 'hex');
        const key = crypto.scryptSync(LICENSE_SECRET, 'salt', 32);
        const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
        let decrypted = decipher.update(data, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return JSON.parse(decrypted);
    } catch {
        return null;
    }
}

/**
 * 验证授权
 */
export function verifyLicense(exeDir: string): {
    valid: boolean;
    message: string;
    info?: LicenseInfo;
} {
    const licensePath = path.join(exeDir, 'license.key');

    if (!fs.existsSync(licensePath)) {
        return { valid: false, message: '授权文件不存在\n请将 license.key 放在程序同级目录' };
    }

    const encrypted = fs.readFileSync(licensePath, 'utf8').trim();
    const info = decryptLicense(encrypted);
    if (!info) {
        return { valid: false, message: '授权文件无效或已损坏' };
    }

    const currentCode = getMachineCode();
    const allowedCodes = [info.machineCode, ...(info.allowedMachines || [])];
    if (!allowedCodes.includes(currentCode)) {
        return { 
            valid: false, 
            message: `机器码不匹配\n当前: ${currentCode}\n授权: ${info.machineCode}` 
        };
    }

    if (info.expireDate !== '永久') {
        if (new Date() > new Date(info.expireDate)) {
            return { valid: false, message: `授权已过期: ${info.expireDate}` };
        }
    }

    return { valid: true, message: '验证通过', info };
}
