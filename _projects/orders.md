---
layout: project
key: orders
title: 门店订单管理后端
description: 基于已有 Java 工程新增门店、商品和订单模块，按顾客和门店创建订单，支持门店查单、明细查询与状态更新。
role: 订单业务模块开发
group: 服务端
stack: ["Java 11", "Spring Boot 2.7.5", "Spring MVC", "Spring Data JPA", "MySQL Connector/J"]
flow: ["提交订单", "关联顾客和门店", "保存订单", "返回订单号"]
repo: https://github.com/c1519278237/jiagou
order: 5
---

## 我做的工作

我在已有的 Spring Boot 工程上沿用通用数据访问和服务基类，[新增门店、门店商品、订单和订单明细模块](https://github.com/c1519278237/jiagou/commit/f362fb2d20a030cad7b4869bddbed663face08fb)。顾客下单时需要指定门店，店员则从本店订单列表进入具体订单，查看每条明细的数量。

## 一笔订单如何写入

[订单控制器](https://github.com/c1519278237/jiagou/blob/master/src/main/java/com/example/cxy/achitectureclass/controller/OrderController.java)用 `POST /order/create` 接收顾客和门店的 ID。[订单服务](https://github.com/c1519278237/jiagou/blob/master/src/main/java/com/example/cxy/achitectureclass/service/OrderService.java)分别取得两个实体的引用，关联到新订单并保存。控制器从保存结果中取出订单号，随成功消息返回。

## 订单查询和状态更新

查单时，服务先按门店 ID 获取门店，再读取关联的订单集合。[明细服务](https://github.com/c1519278237/jiagou/blob/master/src/main/java/com/example/cxy/achitectureclass/service/LineItemService.java)按订单号查询，只填充明细 ID 和数量，继承的日期和删除标记等字段仍会以空值返回。

确认、取消和支付接口分别把状态写为 1、2、3。支付操作只更新本地记录，未接入支付渠道。确认和取消也没有校验前置状态，仍需补充状态转换规则。

## 取消后的订单还能确认吗？

我用原业务代码、Spring Boot 内嵌 Tomcat 和临时 H2 数据库跑了 12 个 HTTP 请求。两家门店分别查到各自的订单，第一笔订单的两条预置明细分别返回数量 2 和 5。测试跳过了 Swagger 配置，没有连接线上数据库或支付渠道。

12 次请求都返回 HTTP 200，但第一笔订单的状态依次为 0、2、1、3。取消之后再次确认仍然成功，说明现在的接口允许覆盖终态。下一步我会给更新操作增加前置状态条件，再用“取消后确认”和“重复确认”两条用例检查状态与返回结果。
