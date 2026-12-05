//     _    _     _
//    / \  | |   | |
//   / _ \ | |   | |
//  / ___ \| |___| |___
// /_/   \_\_____|_____|
//
// By BLxcwg666 <huixcwg@gmail.com>

const express = require("express");
const { Op } = require("sequelize");
const log = require("../../modules/logger");
const { webModel } = require("../../modules/sqlModel");
const redisClient = require("../../modules/redisClient");

const router = express.Router();

// 连接到 Redis
redisClient.connect();

router.get("/", async (req, res) => {
	const { status, tag } = req.query;
	const cacheKey = `data:${status || "all"}:${tag || "all"}`;

	try {
		const cachedData = await redisClient.get(cacheKey);

		if (cachedData) {
			// 找见了就直接返回
			// console.log('found data from redis');
			res.json({
				success: true,
				total: JSON.parse(cachedData).length,
				data: JSON.parse(cachedData),
			});
		} else {
			// 没有就返回数据库中的
			// console.log('not found data from redis');
			getDataFromDB(req, res, cacheKey, status, tag);
		}
	} catch (error) {
		log.err(error, "ALL");
		res.json({ success: false, msg: "出错了呜呜呜~ 请检查控制台输出喵~" });
	}
});

async function getDataFromDB(req, res, cacheKey, status, tag) {
	let queryData = {};
	if (status) {
		queryData.status = status.toUpperCase();
	}

	if (tag) {
		queryData.tag = {
			[Op.like]: `%${tag}%`,
		};
	}

	const queryOptions = { where: queryData };

	const { rows } = await webModel.findAndCountAll(queryOptions);

	const data = rows.map((web) => ({
		id: web.id,
		name: web.name,
		status: web.status,
		url: web.link,
		tag: web.tag,
		failedReason: web.failedReason,
		isManualChecked: web.isManualChecked,
		// 该站对应的 Issue 编号（最后一个有效变更优先，否则申请 Issue），工具端据此跳转；
		// 可空，前端自行判空。
		issue: web.issue,
		// email 供成员列表后台编辑维护（新增/修改站点信息时回填）。
		// /all 是公开接口，因此这里只带出值、不做额外聚合；字段本身可空。
		email: web.email,
		// 连续自动巡查失败次数，后台据此判断站点是否长期异常。
		refail: web.refail,
	}));

	// 写入 redis
	redisClient.setEx(cacheKey, 114514, JSON.stringify(data));
	res.json({ success: true, total: data.length, data: data });
}

module.exports = router;
