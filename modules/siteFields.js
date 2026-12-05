// 站点可选字段（issue / email）的入参规整
// 两列都可空、暂未自动写入，这里只保证写进去的值合法

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeIssue(v) {
    if (v === undefined || v === null || v === '') return { ok: true, value: null };
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0) {
        return { ok: false, msg: "issue 必须是正整数编号" };
    }
    return { ok: true, value: n };
}

function normalizeEmail(v) {
    if (v === undefined || v === null || v === '') return { ok: true, value: null };
    if (typeof v !== 'string' || v.length > 254 || !EMAIL_RE.test(v)) {
        return { ok: false, msg: "email 不是合法的邮箱地址" };
    }
    return { ok: true, value: v };
}

// 连续自动巡查失败次数：非负整数。巡查机器人每轮写回，管理员可在成员列表后台手动订正。
function normalizeRefail(v) {
    if (v === undefined || v === null || v === '') return { ok: true, value: null };
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0) {
        return { ok: false, msg: "refail 必须是非负整数" };
    }
    return { ok: true, value: n };
}

module.exports = { normalizeIssue, normalizeEmail, normalizeRefail };
