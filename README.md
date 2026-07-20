# Monocle

Painel web de administração **em tempo real** para servidores [Unturned](https://store.steampowered.com/app/304930/Unturned/) rodando [RocketMod](https://rocketmod.net/). O Monocle conecta-se ao servidor por WebSocket e mostra jogadores, veículos, construções e o mapa ao vivo, além de permitir ações administrativas (teleporte, itens, broadcast, kick/ban, screenshot remoto e mais).

> Fork de [`viniciusmuller/Monocle`](https://github.com/viniciusmuller/Monocle), usado para administrar o servidor **Sopa de Sapato** (Unturned Vanilla+, PT-BR).

## Arquitetura

| Camada | Pasta | Stack |
| --- | --- | --- |
| **Backend** | [`Monocle/`](Monocle/) | Plugin RocketMod em **C# (.NET Framework 4.8)**. Sobe um servidor WebSocket ([Fleck](https://github.com/statianzo/Fleck)) dentro do processo do Unturned e fala JSON tipado. |
| **Frontend** | [`MonocleFrontend/`](MonocleFrontend/) | SPA **Angular 13** + TypeScript + SCSS, mapa via **Leaflet**. |

O protocolo é um par *request/response* tipado: cada ação tem um `RequestType` (backend `Monocle/Api/Requests.cs`, frontend `types/requests.ts`) e uma resposta/evento correspondente. Ver [`CONTRIBUTING`](#contribuindo) abaixo.

## ⚠️ Aviso de segurança

Este painel tem **poderes de administrador total** sobre o servidor (spawnar itens/veículos, teleportar, dar/limpar inventário, kickar/banir, tirar screenshot da tela do jogador). Leve a sério:

- **Sempre use TLS (`wss://`) em produção.** Configure `UseSsl` + um certificado `.pfx` (ver abaixo). Sem TLS, credenciais e ações trafegam em texto puro.
- **Nunca comite credenciais.** Senhas ficam no `Monocle.configuration.xml` do servidor (fora do git). O frontend nunca embute segredo — as credenciais são digitadas no login.
- **Autorização é feita no servidor.** O frontend só esconde botões; o backend valida o papel de cada usuário (`Monocle/Api/Permissions.cs`). Papéis: `Observer` (só leitura), `Moderator` (kick/ban/broadcast), `Administrator` (tudo).
- Há **lockout** por IP após tentativas de login falhas e **expiração de sessão** configuráveis.

## Pré-requisitos

- **Backend:** um servidor dedicado Unturned com RocketMod instalado; .NET Framework 4.8 SDK (ou Visual Studio/Rider) para compilar; os assemblies do jogo (ver [`BUILD_INSTRUCTIONS.md`](BUILD_INSTRUCTIONS.md)). **O backend não roda isolado — é um plugin carregado pelo Unturned.**
- **Frontend:** Node 16.x (Angular 13). Ou Docker, para servir o build pronto.

## Como rodar

### 1. Backend (plugin)

Compile e instale o plugin. Passo a passo completo em [`BUILD_INSTRUCTIONS.md`](BUILD_INSTRUCTIONS.md):

```bash
cd Monocle
dotnet build
# copie Monocle/bin/Debug/net480/Monocle.dll  -> <servidor>/Rocket/Plugins/
# copie Fleck.dll e Newtonsoft.Json.dll        -> <servidor>/Rocket/Libraries/
```

Ao subir o servidor uma vez, o RocketMod gera `Rocket/Plugins/Monocle/Monocle.configuration.xml`. Edite-o (usuários, porta, TLS, lockout, timeout de sessão) — veja [`.env.example`](.env.example) para a descrição de cada opção. **Reinicie o servidor** após alterar.

### 2. Frontend

Desenvolvimento:

```bash
cd MonocleFrontend
npm install
npm start           # http://localhost:4200
```

Produção (build estático):

```bash
npm run build       # saída em dist/monocle-frontend/
```

Ou via Docker (serve o build com nginx):

```bash
cp .env.example .env   # ajuste as variáveis
docker compose up -d   # frontend em http://localhost:8080
```

Na tela de login, informe host, porta, usuário e senha do plugin, e marque **SSL** se o backend estiver com `UseSsl`.

## Deploy

- **Frontend:** um push na `main` publica automaticamente no GitHub Pages (`.github/workflows/deploy-frontend.yml`). Também há imagem Docker/nginx (acima).
- **Releases:** criar uma tag `v*` dispara `.github/workflows/release.yml`, que builda o frontend, empacota e anexa à release. O `Monocle.dll` do backend **não** é buildado no CI (os assemblies do Unturned não são públicos); anexe-o manualmente à release ou builde localmente.

## Contribuindo

- **Idioma:** UI em PT-BR; nomes de código em inglês.
- **Toda nova ação administrativa** precisa de um par request/response tipado nos dois lados (`Api/Requests.cs` + `Api/Responses.cs` + handler no service; e `types/requests.ts` + `types/responses.ts` + método no `websocket.service.ts`). Use uma ação existente (ex.: teleport) como referência.
- **Toda ação destrutiva/poderosa** deve passar pela autorização de papel e (quando disponível) pelo audit log.
- Não altere mensagens existentes do protocolo sem atualizar **os dois lados** (C# e TS).
- Segredos sempre via config/env; nunca commitados.

## Licença

⚠️ O repositório upstream **não declara uma licença**, portanto o código original é "todos os direitos reservados" por padrão. Antes de adicionar um `LICENSE` a este fork, o mantenedor deve escolher uma licença e, idealmente, alinhar com o autor original. Enquanto isso, nenhum arquivo de licença é incluído para não atribuir termos indevidos sobre código de terceiros.

Ver também [`CHANGELOG.md`](CHANGELOG.md) e [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md).
