# Changelog

Todas as mudanças relevantes deste projeto são documentadas aqui.
Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/);
versionamento em [SemVer](https://semver.org/lang/pt-BR/).

## [Não lançado]

### Segurança
- **Autorização por papel (RBAC) validada no servidor.** Antes, o backend nunca checava o papel do
  usuário: qualquer sessão autenticada (mesmo `Observer`) podia forjar uma requisição e executar
  ações de admin. Adicionado `Monocle/Api/Permissions.cs` (tiers Read < Moderate < Administer,
  fail-closed) e enforcement em `HandleMessage`, com erro tipado `Unauthorized`.
- **Novo papel `Moderator`** (kick/ban/broadcast), entre `Observer` e `Administrator`.
- **TLS (`wss://`)** configurável via `UseSsl` + certificado `.pfx`.
- **Lockout de login** por IP após `MaxFailedLoginAttempts` (que antes não era usado).
- **Expiração de sessão** configurável (`SessionTimeoutMinutes`).
- **Removidas credenciais reais** que estavam hard-coded no formulário de login (e no histórico do
  git — a senha vazada deve ser rotacionada no servidor).

### Adicionado
- Documentação: `README.md` reescrito, `CHANGELOG.md`, `.env.example`.
- Deploy: `docker-compose.yml` + `Dockerfile`/nginx para servir o frontend.

### Corrigido
- Frontend: seções de ação do jogador que apareciam para todos agora respeitam o papel; capacidade
  dividida em `userCanModerate()` e `userCanAdminister()`.
- `release.yml` agora builda e anexa o frontend à release.
- Removidos `console.log` de debug que vazavam dados do jogador.
