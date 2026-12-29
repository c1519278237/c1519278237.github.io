---
layout: project
key: orders
title: 门店订单与并发状态管理
description: "顾客重复点击支付，或门店确认与顾客取消同时发生时，后到的请求可能覆盖已生效的状态。我把原状态校验和写入合并到同一条数据库更新语句中。"
problem: "在原订单接口中，一笔已取消的订单仍然能被确认。顾客和门店同时操作时，后写入的状态可能覆盖先前已经生效的决定。"
solution: "我把订单号、原状态和删除标记写进同一条更新语句。并发请求中，只有仍符合条件的操作能更新订单，其余请求收到明确的冲突提示。"
outcome: "H2 测试库中，4 个并发支付请求仅 1 个成功，其余返回 HTTP 409。取消后再次确认被拒绝，回查仍为已取消。演示不涉及真实扣款。"
role: 订单业务模块开发
group: 服务端
stack: ["Java 11", "Spring Boot 2.7.5", "Spring MVC", "Spring Data JPA", "条件更新", "H2", "JavaScript", "Fetch API", "Promise.allSettled", "JUnit 5"]
flow: ["校验门店与商品", "保存订单和明细", "按原状态更新", "查单核对结果"]
repo: https://github.com/c1519278237/jiagou
order: 6
---

## 浏览器怎样还原竞争条件

我为[演示环境](https://github.com/c1519278237/jiagou#readme)加了一个工作台。选中同一笔订单，同时发送两次支付，页面用 Promise.allSettled 收齐两个结果，再查一次明细。两个状态码解释了谁成功，最后一次查询核对最终状态。确认与取消也可以同时提交。测试目录和页面只在启用 demo 且未启用 mysql 时开放。

## 取消之后，为什么还能确认？

我在 Spring Boot 课程工程上[新增门店、门店商品和订单模块](https://github.com/c1519278237/jiagou/commit/f362fb2d20a030cad7b4869bddbed663face08fb)。复查旧代码时，我用两个门店跑了 12 次 HTTP 请求。每次都返回 200，但同一笔订单却能从未支付变成已取消，再变成已确认、已支付。

原来的接口按订单号直接覆盖状态。即使先查出当前状态再判断，两个请求仍可能同时看到“已支付”，一个确认，另一个取消。要让结果唯一，判断和写入就得放进同一次数据库操作。

## 把业务规则写进更新条件

[订单服务](https://github.com/c1519278237/jiagou/blob/master/src/main/java/com/example/cxy/achitectureclass/service/OrderService.java)限定未支付订单可以支付或软删除，已支付订单可以确认或取消。确认和取消都是终态。支付与退款只在本地记账，未接入资金渠道。

以取消为例，[订单仓储](https://github.com/c1519278237/jiagou/blob/master/src/main/java/com/example/cxy/achitectureclass/dao/OrderDao.java)在同一条 UPDATE 中检查订单号、原状态 3 和未删除标记，匹配后写入 2。若影响行数为零，服务再区分订单缺失或已删除（404）与状态冲突（409）。

## 下单和查单如何衔接

旧客户端仍可只传顾客和门店编号。提交商品时，服务逐项检查所属门店、上架状态和数量，再把订单与明细放在同一个事务中保存。跨店商品会使整笔下单失败。

门店列表与单笔明细共用[明细映射](https://github.com/c1519278237/jiagou/blob/master/src/main/java/com/example/cxy/achitectureclass/dto/LineItemInfo.java)。旧表只记录数量，没有商品关联，对应字段留空。新表能查到商品名称和当前标价，仍缺少下单时的成交价快照。

## 用并发请求复查终态

修复后，我独立启动打包的服务，在 H2 内存库上发出 30 次 HTTP 请求。四次并发支付只有一次成功，另三次返回 409。确认与取消同时提交也只有一个成功。另一笔订单取消后再次确认返回 409，查单仍是已取消。

[自动化测试](https://github.com/c1519278237/jiagou/blob/master/src/test/java/com/example/cxy/achitectureclass/OrderLifecycleTest.java)还覆盖支付和软删除竞争。按门店筛选只限制查询范围，课程工程尚未校验调用者的门店权限。
