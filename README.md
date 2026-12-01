# Wantfood

MVP de cardápio digital multiestabelecimento: vitrine pública, sacola, envio do pedido por WhatsApp e painel administrativo separado por perfil (`master` e `store_admin`).

## Rodar localmente

Requisitos: Node.js 20+ e npm.

```powershell
npm install
npm run dev
```

O cardápio de demonstração fica disponível em `/cardapio/quintal-e-brasa`. O login e os dados reais do painel exigem uma instância Supabase.

## Conectar o Supabase

1. Crie um projeto no [Supabase](https://supabase.com/).
2. No SQL Editor do projeto, execute `supabase/schema.sql`.
   Se o projeto já tinha o esquema anterior, execute no SQL Editor o conteúdo de `supabase/migrations/202612010001_product_options_weekdays.sql` para adicionar os dias da semana, grupos de escolhas e adicionais sem apagar os dados existentes.
   Para habilitar envio de fotos de produtos e da logo, execute também `supabase/migrations/202612010002_store_product_images.sql` no SQL Editor. Ela configura o bucket público de imagens, limite de 5 MB e regras para cada usuário enviar/alterar imagens apenas da própria loja.
   Para permitir retirada no local, execute também `supabase/migrations/202612010003_store_pickup_address.sql`; ela adiciona o endereço de retirada às lojas existentes.
   Para habilitar a troca do banner e o tempo médio de entrega, execute também `supabase/migrations/202612010004_store_branding_delivery_time.sql`.
3. Crie seu usuário master em **Authentication → Users**.
4. Copie o UUID desse usuário e cadastre o perfil pelo SQL Editor:

   ```sql
   insert into public.profiles (id, role, store_id)
   values ('UUID-DO-USUARIO-MASTER', 'master', null);
   ```

5. Crie cada estabelecimento em `public.stores`, uma categoria ou mais em `public.categories`, e produtos em `public.products`. Exemplo:

   ```sql
   insert into public.stores (name, slug, description, whatsapp)
   values ('Minha Loja', 'minha-loja', 'Comida feita com carinho.', '5511999999999')
   returning id;
   ```

6. Crie o usuário do estabelecimento em **Authentication → Users**. Para associá-lo à loja, localize o UUID no Supabase em **Table Editor → public.stores → coluna `id`** (ou use o `id` retornado ao inserir a loja). Em seguida, execute:

   ```sql
   insert into public.profiles (id, role, store_id)
   values ('UUID-DO-USUARIO-DA-LOJA', 'store_admin', 'UUID-DA-LOJA');
   ```

7. Copie `.env.example` para `.env.local` e preencha as credenciais `Project URL` e `anon/public key` em **Project Settings → API**:

   ```dotenv
   VITE_SUPABASE_URL=https://seu-projeto.supabase.co
   VITE_SUPABASE_ANON_KEY=sua-chave-anon-public
   ```

8. Reinicie o servidor local. Acesse `/login` para entrar no painel.

**Segurança:** use somente a chave `anon`/publishable no cliente. Nunca coloque a `service_role`/secret key em variáveis `VITE_*` ou no navegador. O acesso às tabelas é limitado por políticas RLS; master vê as lojas da plataforma e o administrador de loja opera apenas a loja associada ao perfil.

## Escopo do MVP

- Cardápio público responsivo com categorias, busca, sacola e total dos itens.
- Cada produto pode aparecer em dias recorrentes da semana; escolhas (por exemplo arroz e feijão) têm quantidade mínima/máxima e podem cobrar adicionais.
- Coleta de nome, entrega/retirada, endereço e pagamento; o cliente confirma e envia a mensagem estruturada pelo WhatsApp.
- Login Supabase e painel de produtos para os perfis master e administrador de loja.
- Cadastro, edição, remoção e ativação/pausa de produtos; gerenciamento de categorias, informações da loja e criação/seleção de estabelecimentos no painel master.
- Produtos com disponibilidade recorrente por dia da semana e grupos de escolhas obrigatórios/opcionais, limites de seleção e preços adicionais.
- Upload de fotos para produtos e logo do estabelecimento (JPG, PNG e WEBP, até 5 MB), com acesso de escrita separado por loja.
- Endereço configurável pelo lojista, exibido quando o cliente escolhe retirada e incluído no pedido enviado pelo WhatsApp.
- Banner público e tempo médio de entrega configuráveis no painel do lojista.
- Políticas RLS para isolar os dados de cada estabelecimento.

O WhatsApp usado é o link oficial `wa.me` com mensagem pré-preenchida. O pedido é concluído diretamente na conversa; confirmação automática, pagamento online, gestão de entregas e sincronização de mensagens exigem integrações adicionais.

## Próximas etapas para produção

- Publique o repositório na Vercel usando `npm run build` como comando de build e `dist` como diretório de saída. O arquivo `vercel.json` encaminha rotas da aplicação, como `/cardapio/minha-loja`, para o frontend.
- Cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` nas variáveis de ambiente do projeto na Vercel e faça um novo deploy. Sem essas variáveis, o frontend abre, mas os cardápios de lojas reais não carregam.
- Confirme que a loja existe no Supabase, está ativa e que o slug cadastrado corresponde ao endereço `/cardapio/<slug>`.
- Adicionar fluxo seguro de convite de administradores no painel master (Edge Function/servidor com chave secreta protegida).
- Incluir horários de funcionamento.
- Validar termos, privacidade/LGPD, disponibilidade e detalhes comerciais de cada loja.
