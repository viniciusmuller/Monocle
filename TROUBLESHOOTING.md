# Troubleshooting: Plugin Reload

## Problema

Após usar `rocket reload Monocle`, o frontend ainda mostra erros como:
```
Error converting value 'SpawnVehicle' to type 'RequestType'
```

## Causa

O comando `rocket reload` recarrega o plugin, mas as **conexões WebSocket ativas** ainda estão usando a versão antiga do código em memória.

## Solução Rápida ✅

**Reconecte o frontend:**

1. No painel admin, **feche a aba do navegador** ou pressione F5 para recarregar
2. Faça login novamente
3. Teste a funcionalidade

Isso força uma nova conexão WebSocket com o plugin recarregado.

## Solução Alternativa

Se o problema persistir:

1. **Reinicie o servidor Unturned completamente**
2. Isso garante que toda a memória do .NET seja limpa
3. Reconecte o frontend

## Por que isso acontece?

O Monocle cria um servidor WebSocket que:
- Mantém conexões ativas em memória
- Usa serialização JSON com tipos enum
- O `rocket reload` chama `Unload()` e `Load()`, mas conexões antigas podem persistir

## Verificar se funcionou

Após reconectar, teste:
- ✅ Clear Inventory
- ✅ Spawn Vehicle  
- ✅ Gift Items

Se ainda houver erros, reinicie o servidor Unturned.
