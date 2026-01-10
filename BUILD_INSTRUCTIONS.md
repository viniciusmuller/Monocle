# Instruções de Build - Monocle

## ⚠️ IMPORTANTE: Recompilar Backend

Após as mudanças recentes, você **DEVE** recompilar o backend C# para que as novas funcionalidades funcionem.

## Backend (C# Plugin)

### Opção 1: Build via Linha de Comando

```bash
cd /home/codando/projects/opensource/Monocle/Monocle
dotnet build
```

O arquivo compilado estará em:
```
Monocle/bin/Debug/net461/Monocle.dll
```

### Opção 2: Build via Visual Studio / Rider

1. Abra `Monocle.sln` no Visual Studio ou Rider
2. Build → Build Solution (Ctrl+Shift+B)

### Instalar no Servidor

Copie o arquivo `Monocle.dll` para a pasta de plugins do servidor Unturned:

```bash
cp Monocle/bin/Debug/net461/Monocle.dll /caminho/para/servidor/Rocket/Plugins/
```

**Reinicie o servidor Unturned** para carregar a nova versão do plugin.

---

## Frontend (Angular)

O frontend já está funcionando. Para desenvolvimento:

```bash
cd /home/codando/projects/opensource/Monocle/MonocleFrontend
npm start
```

Para produção:

```bash
npm run build
# Arquivos em dist/monocle-frontend/
```

---

## Mudanças que Requerem Recompilação

As seguintes funcionalidades foram adicionadas e **requerem backend atualizado**:

1. ✅ **Clear Player Inventory** - Novo RequestType
2. ✅ **InstanceId real** em ItemModel
3. ✅ **EquipmentModel(UnturnedPlayer)** construtor implementado

Se você tentar usar essas funcionalidades com o backend antigo, receberá erros como:
```
Error converting value 'ClearPlayerInventory' to type 'RequestType'
```

---

## Verificar Versão

Após recompilar e reiniciar o servidor, conecte ao painel admin e verifique:
- Server Details → Monocle Version

A versão deve corresponder à versão no arquivo `Monocle.csproj`.
