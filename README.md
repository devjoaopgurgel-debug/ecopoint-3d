# Gateway privado ECOPOINT 3D

O visualizador acompanha a garrafa PET, a lata ou o papel da tara ao recipiente. O papel tem calha traseira própria. O modo de corte mantém a estrutura do gabinete como referência. As fichas de componentes, a capacidade dos recipientes e o modo passo a passo estão nos controles do modelo. [Engenharia, fluxos e limitações](docs/ENGENHARIA_CONCEITUAL.md)

Na feira, abra https://ecopoint-3d.vercel.app com o login privado ecopoint. O modo integrado identifica a conta pelo código manual ou QR do site.

No cabeçalho, **Modo apresentação** abre um roteiro de 14 etapas. Use Anterior e Próximo ou as setas. Espaço repete a animação da etapa atual e Esc retorna ao visualizador. Os exemplos no monitor são locais ao roteiro. Para registrar uma reciclagem vinculada à conta, use **Demonstrar** depois de sair.

Na Vercel, mantenha o projeto privado independente do site e com Node.js 24. Preserve o segredo do login único e configure o destino oficial do site e o token entre servidores conforme a documentação em `ECOPOINT_SITE/docs/INTEGRACAO_ONLINE.md`. Nunca coloque o token na aplicação Vite. O gateway serve os arquivos versionados em `simulator/dist`.

Execute `npm --prefix simulator ci` e `npm --prefix simulator run build` para atualizar o build local. Execute `npm --prefix simulator test` para conferir motor, gesto, trajetória, integração e proteção. O Vite serve para desenvolvimento da cena. Use o gateway Next.js para verificar autenticação e integração.
