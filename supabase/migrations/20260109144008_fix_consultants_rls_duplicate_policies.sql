/*
  # Corrigir Políticas RLS Duplicadas da Tabela Consultants

  1. Problema Identificado
    - Existem duas políticas SELECT conflitantes:
      - "Users can view consultants based on role" (restritiva)
      - "consultants_select" (permissiva, qual = true)
    - Isso pode causar comportamento inconsistente

  2. Solução
    - Remover a política antiga e restritiva
    - Manter apenas a política simples e permissiva que já existe
    
  3. Segurança
    - A política "consultants_select" com qual = true permite que todos
      usuários autenticados vejam consultores, o que é necessário para
      o funcionamento correto do sistema de mentorias
*/

-- Remover política restritiva duplicada
DROP POLICY IF EXISTS "Users can view consultants based on role" ON consultants;

-- A política "consultants_select" com qual = true já existe e é suficiente
-- Ela permite que todos usuários autenticados vejam consultores