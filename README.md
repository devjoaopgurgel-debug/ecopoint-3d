# Gateway privado ECOPOINT 3D

O visualizador acompanha a garrafa PET, a lata ou o papel da tara ao recipiente. O papel tem calha traseira própria. O modo de corte mantém a estrutura do gabinete como referência. As fichas de componentes, as falhas simuladas e o modo passo a passo estão nos controles do modelo. [Engenharia, fluxos e limitações](docs/ENGENHARIA_CONCEITUAL.md)

Na feira, use `INICIAR_ECOPOINT_SITE.bat` na pasta vizinha. O visualizador em `http://127.0.0.1:3081` usa o login `ecopoint` gerado pelo iniciador. O HTML, os arquivos estáticos e a API passam pelo gateway privado. Código manual, leitura de QR e ciclos vinculados à conta usam o banco isolado da feira.

Na Vercel, mantenha o projeto privado independente do site e com Node.js 24. Preserve o segredo do login único e configure o destino oficial do site e o token entre servidores conforme a documentação em `ECOPOINT_SITE/docs/INTEGRACAO_ONLINE.md`. Nunca coloque o token na aplicação Vite. O gateway serve os arquivos versionados em `simulator/dist`.

Execute `npm --prefix simulator ci` e `npm --prefix simulator run build` para atualizar o build local. Execute `npm --prefix simulator test` para conferir motor, gesto, trajetória, integração e proteção. O Vite serve para desenvolvimento da cena. Use o gateway Next.js para verificar autenticação e integração.
