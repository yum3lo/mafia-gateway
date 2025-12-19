# API Mafia Gateway

The API Gateway serves as the single entry point for all client requests in the Mafia Game microservices architecture (visit the [Mafia Town repository](https://github.com/yum3lo/mafia_town)). It provides centralized authentication, caching, load balancing, and request routing to backend services through a message broker.

## Important features

1. __Centralized authentication__:
  - JWT token validation
  - Token caching for performance
  - Public/protected route management
  - Bearer token extraction and verification

2. __Response caching__:
  - Redis-based distributed caching
  - Configurable TTL per resource type
  - Cache hit/miss logging
  - Automatic cache invalidation

3. __Request routing__:
  - Dynamic service discovery
  - Message broker integration
  - Load balancing across service instances
  - Consistent hashing for Redis replicas

4. __High availability__:
  - Multiple gateway replicas
  - Redis cluster for caching
  - Graceful degradation
  - Health check endpoints

## Redis caching strategy

__Redis client__ (`redisClient.js`)
__Features__:
  - Connection pooling
  - Automatic reconnection
  - Error handling
  - Key expiration management

__Consistent hashing__ (`consistentHash.js`):
  - Distributes cache across Redis replicas
  - Consistent key-to-replica mapping
  - Handles replica failures gracefully

## Github workflow

### Branch structure
- main
- other branches with the following naming convention: `{branch-type}/{service-description}`

### Commit message format
```
<type>(<optional scope>): <description>

<optional body>
```

Types:

- Changes relevant to the API:
  - `feat` commits that add, adjust or remove a new feature to the API
  - `fix` commits that fix an API bug of a preceded `feat` commit
- `refactor` commits that rewrite or restructure code without altering API behavior
- `style` commits that address code style (e.g., white-space, formatting, missing semi-colons) and do not affect application behavior
- `test` commits that add missing tests or correct existing ones
- `docs` commits that exclusively affect documentation
- `build` commits that affect build-related components such as build tools, dependencies, project version, CI/CD pipelines, ...
- `ops` commits that affect operational components like infrastructure, deployment, backup, recovery procedures, ...
- `chore` miscellaneous commits e.g. modifying .gitignore, ...

### Pull request requirements

- Clear title that is descriptive
- Detailed description
- Linked issues, if applicable
- Breaking changes - how it impacts other services, if applicable

## Environment variables

```bash
# Gateway config
GATEWAY_PORT=3000
JWT_SECRET=your_jwt_secret

# Service URLs (internal Docker network)
SERVICE_DISCOVERY_URL=http://service_discovery:8500
USER_MANAGEMENT_URL=http://user_management_service:3001
GAME_SERVICE_URL=http://game_service:3002
COMMUNICATION_SERVICE_URL=http://communication_service:3003
RUMORS_SERVICE_URL=http://rumor_service:3004
SHOP_SERVICE_URL=http://shop-service:3005
ROLEPLAY_SERVICE_URL=http://roleplay-service:3008
CHARACTER_SERVICE_URL=http://character_service:3006
TOWN_SERVICE_URL=http://town_service:3007
TASK_SERVICE_URL=http://task-service:8000
VOTING_SERVICE_URL=http://voting-service:8001

# Redis
REDIS_GAME_HOST=host_name
REDIS_GAME_PORT=6379

# Docker credentials
VERSION=version_tag
DOCKER_USER=user
```
