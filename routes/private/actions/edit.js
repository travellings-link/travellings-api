const express = require('express');
const log = require('../../../modules/logger');
const setLabel = require('../../../utils/setLabel');
const { webModel } = require('../../../modules/sqlModel');
const redisClient = require('../../../modules/redisClient');
const { normalizeIssue, normalizeEmail, normalizeRefail } = require('../../../modules/siteFields');

const router = express.Router();

router.post('/', async (req, res) => {
    const { id, name, link, tag, status, issuesId, issue, email, refail } = req.body;

    if (!id) {
        return res.json({ success: false, msg: "至少应该告诉我编号（id）吧 ヽ(‘⌒´メ)ノ" });
    }

    const issueField = normalizeIssue(issue);
    const emailField = normalizeEmail(email);
    const refailField = normalizeRefail(refail);
    if (!issueField.ok) return res.json({ success: false, msg: issueField.msg });
    if (!emailField.ok) return res.json({ success: false, msg: emailField.msg });
    if (!refailField.ok) return res.json({ success: false, msg: refailField.msg });

    try {
        const web = await webModel.findByPk(id);
        if (web) {
            const oldWeb = { ...web.get() }; // 复制更新前的数据

            if (name) web.name = name;
            if (link) web.link = link;
            if (tag) web.tag = tag;
            if (status) web.status = status;
            // issue / email 可选；显式传 null/空串表示清空，不传则不改动
            if (issue !== undefined) web.issue = issueField.value;
            if (email !== undefined) web.email = emailField.value;
            // refail 是 NOT NULL 列，显式传 null 表示清空时回落成 0
            if (refail !== undefined) web.refail = refailField.value ?? 0;

            await web.save();

            const updatedWeb = web.get(); // 获取更新后的数据

            // 清除缓存
            const cacheKey = await redisClient.keys('data:*');
            if (cacheKey.length) await redisClient.del(cacheKey);
            // 返回结果
            res.json({ success: true, msg: "修改完成 ´･ᴗ･`", data: { oldWeb, updatedWeb } });

            // 顺手添加 label
            if (issuesId) {
                setLabel(issuesId)
                    .catch(error => {
                        log.warn(error, "ACTION");
                    });
            }

        } else {
            res.json({ success: false, msg: "没找到这个站点 -_-#" });
        }
    } catch (error) {
        log.err(error, "ACTION");
        res.json({ success: false, msg: "出错了呜呜呜~ 请检查控制台输出喵~" });
    }
});

module.exports = router;