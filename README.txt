PAINEL ANDRÉ COM LOGIN

1. Crie um projeto no Supabase.
2. Vá em SQL Editor > New Query.
3. Cole e rode o arquivo supabase-tabela.sql.
4. Vá em Authentication > Sign In / Providers.
5. Ative Email.
6. Vá em Authentication > Users.
7. Crie seu usuário com e-mail e senha.
8. Vá em Project Settings > API.
9. Copie Project URL e anon public key.
10. Abra script.js.
11. Troque:
const SUPABASE_URL = "COLE_AQUI";
const SUPABASE_KEY = "COLE_AQUI";
12. Suba todos os arquivos no GitHub.
13. Ative GitHub Pages: Settings > Pages > Branch main > Save.
14. Abra o site, entre com seu login e clique em Ativar notificações.

IMPORTANTE:
A URL do Supabase deve ser assim:
https://xxxxx.supabase.co
Não coloque /rest/v1.
