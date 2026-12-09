# CORE-013 verification checklist

- [ ] TypeScript compilation succeeds after workspace dependencies are configured.
- [ ] Registry validation returns no errors.
- [ ] CAPACIDAD and ERUDITOS remain separate modules.
- [ ] No module is marked enabled solely because a scaffold exists.
- [ ] Domain authorization is checked independently of capability metadata.
- [ ] Cross-module events use outbox + idempotent consumers.
- [ ] AI context is permission-filtered before routing.
- [ ] Billing and safety gates run before metered agent/tool execution.
- [ ] Integration tests pass against isolated development infrastructure.
- [ ] Production deployment is performed only after explicit environment review.
