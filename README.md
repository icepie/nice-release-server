# Nice Release Server

使用 `Gin + React + Ant Design` 构建的软件发布后台基础架构，当前版本重点完成后端 API 骨架、前端管理端骨架，以及本地开发联调方式。
当前默认使用 `data/store.json` 作为本地持久化文件，服务首次启动时会自动生成种子数据。

## 目录结构

```text
.
├── cmd/server              # Gin 服务入口
├── internal/app            # 应用启动与装配
├── internal/config         # 环境配置
├── internal/http           # 路由注册与中间件
├── internal/release        # 发布领域模型、仓储、服务、处理器
├── internal/respond        # 通用 JSON 响应
└── web                     # React + Ant Design 管理端
```

## 后端能力

- `GET /api/v1/health` 健康检查
- `GET /api/v1/summary` 仪表盘摘要
- `GET /api/v1/applications` 应用列表
- `GET /api/v1/applications/:id` 应用详情与版本列表
- `POST /api/v1/applications` 创建应用
- `GET /api/v1/releases` 发布列表
- `POST /api/v1/releases` 创建发布
- `GET /api/v1/releases/:id` 发布详情
- `PATCH /api/v1/releases/:id/status` 变更版本状态

当前仓储默认采用 JSON 文件持久化实现，方便先把业务边界、接口契约和前端联调链路定住。后续可以把 `internal/release.Repository` 替换为数据库实现，不影响 handler 与前端调用层。
当前已支持的基础动作包括：创建应用、创建版本、查看应用详情、发布草稿版本、归档版本、恢复草稿。
前端当前使用 Ant Design `Menu` 作为后台主导航，并通过 React Router 拆分为 `/dashboard / applications / releases / artifacts` 四个路由视图。
版本发布页当前支持即时过滤、URL 查询参数同步、表格排序、固定关键列，以及批量发布 / 批量归档 / 批量恢复草稿。

## 本地开发

### 1. 启动后端

```bash
go run ./cmd/server
```

默认监听 `http://localhost:8080`。
默认数据文件路径为 `data/store.json`，可通过环境变量 `DATA_FILE` 覆盖。

如果你已经安装了 `air`，也可以直接热重载开发：

```bash
make air
```

对应配置文件是根目录的 `.air.toml`，当前只监听后端 Go 文件，默认忽略 `web/`、`data/` 和 `tmp/`。

### 2. 启动前端

```bash
cd web
npm install
npm run dev
```

默认前端地址 `http://localhost:5173`，并通过 Vite 代理把 `/api` 请求转发到后端。

### 3. 构建前端并由 Gin 托管

```bash
cd web
npm run build
cd ..
go run ./cmd/server
```

当 `web/dist/index.html` 存在时，Gin 会自动托管构建后的前端静态资源。

## 后续建议

- 接入数据库与迁移工具，替换 JSON 文件仓储
- 增加文件上传、对象存储和下载鉴权
- 增加登录鉴权、角色权限与审计日志
- 增加发布渠道、灰度规则、回滚与签名校验
