## 1. 架构设计

```mermaid
flowchart TD
    A["前端 (React + Vite)"] --> B["Canvas 渲染引擎"]
    A --> C["参数控制组件"]
    A --> D["数据展示组件"]
    A --> E["API 客户端"]
    E --> F["后端 (Node.js + Express)"]
    F --> G["寇拉理论计算模块"]
    F --> H["数据库操作层"]
    H --> I["SQLite 数据库"]
```

## 2. 技术描述

- **前端**：React@18 + Vite + TailwindCSS@3
- **初始化工具**：Vite
- **后端**：Node.js + Express@4
- **数据库**：SQLite + better-sqlite3
- **Canvas 渲染**：原生 HTML5 Canvas API
- **状态管理**：React useState/useReducer
- **实时通信**：HTTP REST API

## 3. 路由定义

| 路由 | 用途 |
|-------|---------|
| / | 主模拟页面 |
| /snapshots | 历史快照页面 |

## 4. API 定义

### 4.1 类型定义

```typescript
interface AerosolParticle {
  id: string;
  x: number;
  y: number;
  diameter: number;
  composition: string;
  isActivated: boolean;
  currentDiameter: number;
}

interface SimulationParams {
  supersaturation: number;
  particleComposition: string;
  particleCount: number;
}

interface SimulationResult {
  criticalDiameter: number;
  activationFraction: number;
  activatedCount: number;
  totalCount: number;
}

interface Snapshot {
  id: number;
  timestamp: string;
  params: SimulationParams;
  result: SimulationResult;
  particles: AerosolParticle[];
}
```

### 4.2 API 端点

| 方法 | 路径 | 描述 | 请求体 | 响应 |
|------|------|------|--------|------|
| POST | /api/simulate | 执行模拟计算 | SimulationParams | SimulationResult |
| POST | /api/snapshots | 保存快照 | { params, result, particles } | Snapshot |
| GET | /api/snapshots | 获取所有快照 | - | Snapshot[] |
| GET | /api/snapshots/:id | 获取单个快照 | - | Snapshot |
| DELETE | /api/snapshots/:id | 删除快照 | - | - |

## 5. 服务器架构图

```mermaid
flowchart LR
    A["API 路由层"] --> B["服务层"]
    B --> C["数据访问层"]
    C --> D["SQLite 数据库"]
    
    A1["POST /api/simulate"] --> B1["SimulationService"]
    A2["POST /api/snapshots"] --> B2["SnapshotService"]
    A3["GET /api/snapshots"] --> B2
    
    B1 --> C1["KohlerTheory"]
    B2 --> C2["SnapshotRepository"]
    C2 --> D
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    SNAPSHOTS {
        INTEGER id PK
        TEXT timestamp
        REAL supersaturation
        TEXT particle_composition
        INTEGER particle_count
        REAL critical_diameter
        REAL activation_fraction
        INTEGER activated_count
        TEXT particles_json
    }
```

### 6.2 数据定义语言

```sql
CREATE TABLE IF NOT EXISTS snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp TEXT NOT NULL,
  supersaturation REAL NOT NULL,
  particle_composition TEXT NOT NULL,
  particle_count INTEGER NOT NULL,
  critical_diameter REAL NOT NULL,
  activation_fraction REAL NOT NULL,
  activated_count INTEGER NOT NULL,
  particles_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_snapshots_timestamp ON snapshots(timestamp);
```

## 7. 寇拉理论计算核心

简化寇拉方程描述：
- 开尔文效应（曲率项）：描述小粒子表面的蒸汽压升高
- 溶质效应（拉乌尔项）：描述可溶性溶质降低溶液的蒸汽压
- 临界直径：粒子能够自发活化增长的最小直径
- 临界过饱和度：对应临界直径的过饱和度值

核心公式（简化版）：
S = (4σM)/(RTρd) - (3n_sM_w)/(4πρd³)

其中：
- S：过饱和度
- σ：表面张力
- M：水的摩尔质量
- R：气体常数
- T：温度
- ρ：水的密度
- d：粒子直径
- n_s：溶质的摩尔数
- M_w：水的摩尔质量
