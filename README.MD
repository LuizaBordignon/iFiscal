# iFiscal — Plataforma de Integração Fiscal (NFS-e)

Serviço assíncrono para recebimento, processamento e notificação de emissão de NFS-e (simulada no padrão Portal Nacional / Sefin Nacional).

## Fluxo Principal
1. O cliente envia um pedido de emissão para a API com o header `Idempotency-Key`.
2. A API valida os dados, verifica idempotência no PostgreSQL, salva a NFS-e como `PENDING` e publica na fila de emissão do RabbitMQ, respondendo `202 Accepted`.
3. O Worker consome a fila, muda para `PROCESSING` e envia para o **Simulador do Portal Nacional da NFS-e**.
4. Ao atingir um estado final (`AUTHORIZED`, `REJECTED` ou `FAILED`), o sistema publica um evento na fila de **Webhooks**.
5. O Worker de Webhook envia um `POST` assinado com **HMAC-SHA256** para a URL configurada do cliente.

## Estados da NFS-e
- `PENDING`: recebida pela API, aguardando processamento na fila.
- `PROCESSING`: em processamento pelo worker.
- `AUTHORIZED`: autorizada pelo simulador do Portal Nacional.
- `REJECTED`: rejeitada por erro definitivo de regra fiscal (sem retry).
- `FAILED`: falhou por instabilidade após esgotar todas as tentativas (enviada para DLQ).

## Decisões de Arquitetura
- **Idempotência:** Header `Idempotency-Key` único por cliente. Mesma chave + mesmo payload retorna o documento existente; mesma chave + payload diferente retorna `409 Conflict`.
- **Simulador Sefin Nacional:** Controlado por regras previsíveis nos dados de entrada (para testar sucesso, rejeição fiscal e instabilidade).
- **Retry e DLQ:** Máximo de **3 tentativas** para erros transitórios, com backoff de **5s → 15s → 45s**, antes de encaminhar para a Dead Letter Queue (DLQ).
- **Webhooks:** Disparados apenas nos estados finais, em fila separada, com assinatura `HMAC-SHA256` no header.

## Stack
- Bun + TypeScript + REact
- PostgreSQL
- RabbitMQ
- Docker & Docker Compose
- Deploy: Dokploy