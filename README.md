# Mensalidade Fácil

Sistema para cobrar mensalidades de academia, escola, aulas particulares, condomínio e qualquer negócio com pagamento recorrente. O dono vê quem pagou, quem vence hoje e quem está atrasado, e cobra pelo WhatsApp com o **Pix copia e cola** já preenchido com o valor.

Feito em HTML, CSS e JavaScript puro (sem bibliotecas), instalável como app (PWA).

## Como fica

| Painel do mês | Pix copia e cola | Cobrar | Alunos |
|:-:|:-:|:-:|:-:|
| <img src="prints/1painel.jpg" width="200"> | <img src="prints/3pix.jpg" width="200"> | <img src="prints/4pagar.jpg" width="200"> | <img src="prints/6alunos.jpg" width="200"> |

## O que ele faz
- **Painel do mês:** quanto foi recebido, quanto falta, quanto está atrasado e uma régua com os vencimentos de cada dia
- **Cobrança no WhatsApp:** mensagem pronta com nome, valor, vencimento e o código Pix
- **Pix:** gera o código "copia e cola" e o QR Code no padrão do Banco Central. O dinheiro cai direto na conta do dono, sem intermediário e sem taxa
- **Marcar pago:** forma de pagamento (Pix, dinheiro, cartão), data e valor, com opção de desfazer
- **Alunos:** cadastro com WhatsApp, valor, dia de vencimento e plano; busca por nome; aviso de meses em aberto
- **Recebidos:** total do mês por forma de pagamento
- **Cópia de segurança:** salva e restaura todos os dados em um arquivo

## Como abrir no VS Code
1. Abra a pasta no VS Code (File > Open Folder).
2. Instale a extensão **Live Server**.
3. Clique com o botão direito em `index.html` > **Open with Live Server**.
4. Em **Ajustes**, cadastre o nome do negócio e a chave Pix. Use "Carregar alunos de exemplo" para ver o sistema cheio.

## Estrutura
```
index.html      página única do app
css/style.css   visual
js/data.js      regras: situação de cada aluno no mês, totais, mensagem
js/pix.js       gerador do Pix copia e cola (BR Code + CRC16)
js/app.js       telas e ações
js/qr.js        gerador de QR Code (MIT, Kazuhiko Arase)
sw.js, manifest instalação como app
```

## Limites atuais
- Os dados ficam **só no aparelho** (localStorage). Use a cópia de segurança com frequência.
- O Pix usa o código estático com o valor: o sistema **não confirma sozinho** que o aluno pagou. O dono marca como pago ao ver o dinheiro na conta.
- Para confirmação automática do pagamento e dados na nuvem em vários aparelhos, o próximo passo é ligar a um banco (Supabase) e a um serviço de cobrança com Pix.

## Publicar
Arraste a pasta no Netlify ou suba os arquivos no GitHub Pages. Ao publicar uma versão nova, troque `VERSION` em `sw.js`.

---
Desenvolvido por Luis Dev · (12) 99249-8702 · @luisrlq171
