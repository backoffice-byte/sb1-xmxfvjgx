/*
  # Corrigir Trigger para Lidar com Emails Existentes

  ## Problema
  Quando um usuário tenta se registrar com um email que já tem um perfil no sistema 
  (importado anteriormente), o trigger falha ao tentar criar um novo perfil.

  ## Solução
  - Verificar se já existe um perfil com aquele email
  - Se existir, fazer merge dos dados ao invés de criar novo
  - Atualizar todas as referências para o novo ID de autenticação
  - Manter os dados históricos importantes
*/

-- Recriar a função handle_new_user com verificação de email existente
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_existing_profile_id uuid;
  v_existing_consultant_id uuid;
  v_full_name text;
BEGIN
  -- Extrair o nome completo dos metadados
  v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email);

  -- Verificar se já existe um perfil com este email (mas ID diferente)
  SELECT id INTO v_existing_profile_id
  FROM public.profiles
  WHERE email = NEW.email AND id != NEW.id
  LIMIT 1;

  -- Se encontrou perfil existente, fazer merge
  IF v_existing_profile_id IS NOT NULL THEN
    -- Buscar consultor existente
    SELECT id INTO v_existing_consultant_id
    FROM public.consultants
    WHERE profile_id = v_existing_profile_id
    LIMIT 1;

    -- Atualizar referências em outras tabelas
    UPDATE public.onboarding_processes 
    SET supervisor_id = NEW.id 
    WHERE supervisor_id = v_existing_profile_id;
    
    UPDATE public.documents 
    SET uploaded_by = NEW.id 
    WHERE uploaded_by = v_existing_profile_id;
    
    UPDATE public.feedbacks 
    SET consultant_id = NEW.id 
    WHERE consultant_id = v_existing_profile_id;
    
    UPDATE public.feedbacks 
    SET supervisor_id = NEW.id 
    WHERE supervisor_id = v_existing_profile_id;

    UPDATE public.trainings
    SET created_by = NEW.id
    WHERE created_by = v_existing_profile_id;

    UPDATE public.events
    SET created_by = NEW.id
    WHERE created_by = v_existing_profile_id;

    UPDATE public.audits
    SET auditor_id = NEW.id
    WHERE auditor_id = v_existing_profile_id;

    UPDATE public.audits
    SET consultant_id = NEW.id
    WHERE consultant_id = v_existing_profile_id;

    UPDATE public.supervisor_requests
    SET consultant_id = NEW.id
    WHERE consultant_id = v_existing_profile_id;

    UPDATE public.supervisor_requests
    SET supervisor_id = NEW.id
    WHERE supervisor_id = v_existing_profile_id;

    -- Criar novo perfil com dados do existente
    INSERT INTO public.profiles (id, email, full_name, role, status)
    SELECT
      NEW.id,
      NEW.email,
      COALESCE(v_full_name, full_name),
      role,
      status
    FROM public.profiles
    WHERE id = v_existing_profile_id;

    -- Migrar dados do consultor se existir
    IF v_existing_consultant_id IS NOT NULL THEN
      INSERT INTO public.consultants (
        profile_id, 
        hire_date, 
        status, 
        department, 
        job_title, 
        product,
        supervisor_id
      )
      SELECT
        NEW.id,
        hire_date,
        status,
        department,
        job_title,
        product,
        supervisor_id
      FROM public.consultants
      WHERE id = v_existing_consultant_id;

      -- Deletar consultor antigo
      DELETE FROM public.consultants WHERE id = v_existing_consultant_id;
    ELSE
      -- Criar novo consultor se não existia
      INSERT INTO public.consultants (profile_id, hire_date, status)
      VALUES (NEW.id, CURRENT_DATE, 'ativo');
    END IF;

    -- Deletar perfil antigo
    DELETE FROM public.profiles WHERE id = v_existing_profile_id;

  ELSE
    -- Perfil novo, criar normalmente
    INSERT INTO public.profiles (id, email, full_name, role, status)
    VALUES (
      NEW.id,
      NEW.email,
      v_full_name,
      'consultor'::user_role,
      'ativo'::user_status
    );

    -- Criar registro de consultor
    INSERT INTO public.consultants (profile_id, hire_date, status)
    VALUES (NEW.id, CURRENT_DATE, 'ativo');
  END IF;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log erro mas não falhar
    RAISE WARNING 'Error in handle_new_user trigger: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- Garantir que o trigger existe
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
