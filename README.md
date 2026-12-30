# Serve It Up!

## Partidas pela rede

Requer Node.js 22.15 ou mais recente no computador que hospeda. No Windows, abra Jogar.cmd. Outra opção é executar `node server.js` na pasta do projeto. O servidor usa apenas módulos nativos do Node.js. Mantenha o terminal aberto durante a partida e use Ctrl+C para encerrar.

1. Para testar no próprio computador, abra http://localhost:8080 em duas abas. Para outros aparelhos no mesmo Wi-Fi, abra o endereço de rede local mostrado no terminal correspondente à interface Wi-Fi ou Ethernet. O endereço localhost sempre aponta para o próprio aparelho.
2. Escolha um mapa na tela inicial, clique em **Jogar online**, digite um apelido, selecione o avatar e crie uma sala.
3. Use **Copiar link** ou compartilhe o endereço do servidor e o código de oito caracteres. Cada convidado informa seu apelido e clica em **Entrar**. O servidor distribui o mapa automaticamente.
4. De dois a quatro chefs podem jogar. Todos clicam em **Estou pronto** e o anfitrião inicia. Cada pessoa usa os controles do P1 no próprio aparelho. Esc abre o menu individual e o turno continua. Ao final, confirme novamente para uma revanche.

Se o acesso pela rede falhar, confira se os aparelhos estão na mesma rede, se há isolamento de clientes no roteador e se a porta TCP 8080 está acessível no perfil de rede privada do anfitrião. HOST controla a interface de escuta, por padrão 0.0.0.0. PORT altera a porta. O endereço de rede local não funciona para amigos em outras redes.

Em uma queda de conexão, a aba tenta recuperar a vaga por 30 segundos. O código da sala é compartilhável. O token individual fica no sessionStorage da aba. O primeiro participante conectado assume quando o anfitrião sai. Após a reserva expirar, o item em mãos fica disponível no chão. O número de chefs usado para a dificuldade muda na próxima partida. Salas ficam em memória e terminam quando o servidor reinicia ou todos saem. Não há contas nem ranking persistente.

## Hospedagem na internet

O servidor entrega a página e o WebSocket em /socket pela mesma origem. Para acesso fora da rede, hospede uma instância Node.js persistente ou o contêiner abaixo com endereço HTTPS e suporte a WSS. Configure o proxy para preservar o cabeçalho Host público, repassar Upgrade e Connection e encaminhar /socket para o mesmo processo. Use /health para sondar o servidor. Abra o endereço público antes de copiar convites. Não há serviço de hospedagem contratado ou configurado neste projeto.

```sh
docker build -t serve-it-up .
docker run --rm -p 8080:8080 serve-it-up
```

## Modo local

Abra index.html diretamente para jogar solo ou com teclado compartilhado. Mapas locais pertencem ao navegador e à origem da página. Exporte o JSON na versão anterior e importe na Oficina se mudar de endereço.

## Jogar em equipe

Selecione um mapa e a quantidade de chefs locais antes de jogar. Todos usam o mesmo teclado. Cada chef tem suas próprias mãos. As bancadas, equipamentos, pedidos, pontos e o relógio são compartilhados. Use bancadas para repassar itens. Esc pausa e permite encerrar o turno para voltar à seleção.

| Chef | Movimento | Interagir | Trabalho manual | Corrida | Arremesso |
| --- | --- | --- | --- | --- | --- |
| P1 | WASD | E | Espaço | Shift esquerdo | Q |
| P2 | Setas | Enter | Ponto | Shift direito | Vírgula |
| P3 | IJKL | O | U | P | Y |
| P4 | 8456 numérico | 9 numérico | 7 numérico | + numérico | 0 numérico |

Segure a tecla de trabalho nas estações manuais. Interaja para colocar e retirar na chapa, no forno e na fritadeira. Em solo, ambos os Shift funcionam. Um toque curto no Shift do P1 dá impulso. O quarto chef precisa de teclado numérico. Alguns teclados não registram muitas teclas simultâneas.

## Arremesso, montagem e louça

Vire o chef para o destino e observe a mira colorida. O lançamento atravessa obstáculos até seis casas, com preferência por um colega livre na direção da mira. Se ninguém receber, interaja na bancada ou sobre o item no chão para recuperá-lo. Pratos montados, espetinhos com palito e louça suja ficam nas mãos.

Após o preparo, leve o alimento à estação indicada e use a tecla de interação a cada etapa. Sirva as fritas e o brownie no prato. Passe o espetinho pelo palito e em seguida pelo prato. Monte as bebidas no copo e o bolinho na fôrma. Palitos e fôrmas são descartáveis.

O estoque compartilhado começa com três pratos e três copos. Seis segundos após a entrega ou o descarte de um recipiente, ele aparece sujo no Retorno. Pegue uma peça com as mãos livres e segure a tecla de trabalho na Pia. A lavagem dura 2,5 segundos em solo, pode ser retomada e devolve a peça ao estoque. Se faltar louça, guarde o alimento na bancada enquanto lava.

## Oficina

Os mapas antigos de 9 × 9 são expandidos no carregamento. Confira as bordas antes de salvar uma nova versão. Em Editar mapa, parta de um cenário existente ou use Limpar. A grade 13 × 13 é vista de cima. No jogo, avançar uma coluna move para baixo e à direita, e avançar uma linha move para baixo e à esquerda. Selecione um elemento e clique na célula. O botão direito apaga. Desfazer restaura a última alteração da grade.

- Mar e lava são obstáculos. As pontes A e B alternam a cada ciclo. Com lava, todas as pontes recolhem no último quarto de cada ciclo. Um trecho ocupado permanece até o chef sair.
- Via substitui a coluna inteira. Apagar um trecho remove a via inteira. Carros atravessam a coluna e interrompem o chef por 0,65 s. O item permanece nas mãos.
- O ciclo base aceita de 4 a 30 segundos. Coloque exatamente um início, mantenha as seis caixas, todos os equipamentos, a entrega, os quatro pontos de montagem, a pia, o retorno, a lixeira e ao menos uma bancada. Reserve quatro pisos de partida incluindo o início. A validação verifica acesso por fase, sem garantir que o percurso seja rápido.
- Salvar e selecionar abre a configuração da partida. Troque o nome para criar uma cópia. Importar abre um rascunho. Exportar grava um JSON com name, period e cells, uma lista de 169 nomes em ordem de leitura.

## Ritmo

O turno dura 180 segundos, com três pedidos simultâneos. Para n chefs, o prazo de cada pedido é 75 / (1 + 0,48 × (n − 1)), arredondado ao segundo. O preparo manual e automático usa o tempo base dividido por 1 + 0,15 × (n − 1). O período dos mapas é dividido por 1 + 0,08 × (n − 1). A janela de entrega diminui mais rapidamente que os tempos de preparo.

| Chefs | Pedido | Corte | Forno | Ciclo base de 10 s |
| --- | --- | --- | --- | --- | --- |
| 1 | 75 s | 1,20 s | 8,00 s | 10,00 s |
| 2 | 51 s | 1,04 s | 6,96 s | 9,26 s |
| 3 | 38 s | 0,92 s | 6,15 s | 8,62 s |
| 4 | 31 s | 0,83 s | 5,52 s | 8,06 s |

## Desenvolvimento

maps.js define os modelos, a validação e os eventos. game.js mantém o mundo compartilhado e as ações individuais. render.js desenha o cenário. ui.js lê o teclado e atualiza os chefs em ordem, com o primeiro avançando os relógios comuns. studio.js controla o editor e a seleção.

server.js gerencia salas, sessões e a simulação em 60 passos por segundo. transport.js trata o WebSocket. online.js envia comandos e interpola os estados recebidos 20 vezes por segundo. Pontos, inventário e pedidos são calculados pelo servidor. O apelido e o avatar aparecem acima do chef.

Use `npm test` para executar as quatro suítes. test.js e maps.test.js cobrem as regras locais. online.test.js usa clientes WebSocket reais e um turno curto. client.test.js executa os scripts de duas páginas com DOM e Canvas simulados, conectadas a um servidor real. Os testes não verificam a aparência em um navegador nem o acesso externo.
