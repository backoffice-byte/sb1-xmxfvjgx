# Formato do Excel para Auditoria

## Colunas Obrigatórias

O arquivo Excel deve conter as seguintes colunas (a ordem não importa):

| Coluna | Tipo | Descrição | Exemplo |
|--------|------|-----------|---------|
| **Consultor** | Texto | Nome do consultor | João Silva |
| **Data** | Data | Data da venda | 2024-12-19 ou 19/12/2024 |
| **Valor** | Número | Valor da venda | 1500.00 |
| **Status** | Texto | Status da venda | ok, inconsistencia, erro_qualidade, erro_sistema |
| **Inconsistencia** | Texto | Tipo de inconsistência (se houver) | Dados incorretos |
| **Qualidade** | Número | Nota de qualidade (0-100) | 85 |
| **Erro Conversa** | Sim/Não | Erro na conversa | Sim ou Não |
| **Erro Sistema** | Sim/Não | Erro no sistema | Sim ou Não |
| **Observacoes** | Texto | Observações gerais | Cliente pediu desconto |

## Exemplo de Dados

```
Consultor         | Data       | Valor   | Status          | Inconsistencia | Qualidade | Erro Conversa | Erro Sistema | Observacoes
------------------|------------|---------|-----------------|----------------|-----------|---------------|--------------|-------------
João Silva        | 2024-12-19 | 1500.00 | ok              |                | 95        | Não           | Não          |
Maria Santos      | 2024-12-18 | 2300.00 | inconsistencia  | Valor errado   | 70        | Não           | Sim          | Sistema não calculou corretamente
Pedro Costa       | 2024-12-17 | 1800.00 | ok              |                | 88        | Não           | Não          |
Ana Oliveira      | 2024-12-16 | 1200.00 | erro_qualidade  |                | 45        | Sim           | Não          | Atendimento inadequado
```

## Status Disponíveis

- **ok**: Venda sem problemas
- **inconsistencia**: Venda com inconsistências nos dados
- **erro_qualidade**: Problemas de qualidade no atendimento
- **erro_sistema**: Erros técnicos do sistema

## Notas

- Os campos **Consultor**, **Data**, **Valor** e **Status** são obrigatórios
- A **Qualidade** deve ser um número entre 0 e 100
- **Erro Conversa** e **Erro Sistema** aceitam "Sim" ou "Não"
- Outros campos podem ficar vazios se não aplicável
