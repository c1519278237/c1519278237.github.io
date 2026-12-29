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
order: 7
---

## 我做的工作

我在已有的 Spring Boot 工程上沿用通用数据访问和服务基类，[新增门店、门店商品、订单和订单明细模块](https://github.com/c1519278237/jiagou/commit/f362fb2d20a030cad7b4869bddbed663face08fb)。顾客下单时需要指定门店，店员则从本店订单列表进入具体订单，查看每条明细的数量。

## 一笔订单如何写入

[订单控制器](https://github.com/c1519278237/jiagou/blob/master/src/main/java/com/example/cxy/achitectureclass/controller/OrderController.java)用 `POST /order/create` 接收顾客和门店的 ID。[订单服务](https://github.com/c1519278237/jiagou/blob/master/src/main/java/com/example/cxy/achitectureclass/service/OrderService.java)分别取得两个实体的引用，关联到新订单并保存。控制器从保存结果中取出订单号，随成功消息返回。

## 订单查询和状态更新

查单时，服务先按门店 ID 获取门店，再读取关联的订单集合。[明细服务](https://github.com/c1519278237/jiagou/blob/master/src/main/java/com/example/cxy/achitectureclass/service/LineItemService.java)按订单号查询，将每条记录转换成只含明细 ID 和数量的对象。

确认、取消和支付接口分别把状态写为 1、2、3。支付操作只更新本地记录，未接入支付渠道。确认和取消也没有校验前置状态，仍需补充状态转换规则。

## 如何验证

准备两家门店和同一位顾客，分别创建订单，记录返回的订单号。按门店查询，核对各自列表中只出现本店的订单。再用一笔含多条明细的订单核对数量，依次调用取消和确认接口，检查已取消的状态是否被覆盖。
