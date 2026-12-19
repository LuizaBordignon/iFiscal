RabbitMQ na prática:

Estou construindo um sistema de notas fiscais e vou usar o RabbitMQ para ajudar na questão do processamento de uma NFSe. Hoje é impossível deixar a nossa API conectada direto com o Portal Nacional só esperando ele responder. Então para resolver isso, a API salva a nota no banco de dados e manda o pedido pro RabbitMQ e a própria API responde na hora pro cliente "Eu recebi sua nota e estou processando"

Se o Portal estiver fora do ar, o worker(um thread que roda em segundo plano para executar tarefas sem travar o fluxo principal do sistema, nesse caso o worker fica olhando a fila do rabbitmq e quando chega uma mensagem, ele chama o portal nacional para processar a emissão) não pode ficar consultado a cada milissegundo porque se não vai ficar em um looping infinito (o looping infinito acontece porque caso o porta nacional devolva com um erro e o worker devolvesse a mesma mensagem, voltaria para a fila de novo, o worker leria a mensagem de erro de novo, e chamaria o portal nacional e ficaria nessa para sempre. O que sobrecarrega a CPU e bombardeando o portal nacional com muita requisição) . Ele espera alguns segundos e pergunta para a api do portal nacional se já deu certo. 

Para a configuração do RabbitMQ, usamos o Exchange, Queue and Streams e Bindings

O Exchange, configuramos ele para ser a recepção dos itens que vão chegando. No RabbitMQ, o item não vai direto para a fila, ele passa sempre pelo exchange. É decidido dessa forma para desaclopamento, para não precisar ficar mudando uma linha da sua API para um dia querer trocar o tipo de fila por exemplo. Os tipos(types) que colocamos no Exchange são:

Direct: ele entrega a mensagem por igualdade extada do routing key (o routing key é basicamente um chave de roteamento que indica para qual caminho a mensagem deve ir. Por exemplo: emission.process, esse é o nome do routing key. Ele serve para que o rabbit mq entenda aonde que vai essa mensagem, na hora de configurar o caminho (no Binding): Você avisa a Exchange ifiscal.direct: "Quando chegar uma carta escrita emission.process do lado de fora, jogue ela dentro da fila nfse.emission." e também na hora de enviar a mensagem (no Publish): A sua API (ou você lá no painel) entrega a mensagem para a ifiscal.direct e preenche o campo Routing key com emission.process.)

Fanout: manda uma copia de todas as mensagens para todas as filas que estiverem ligadas com binding

Topic: usa padroes com curingas para rotear padroes ex: nfse.*.authorized ou nfse.#)

headers: decide mandar olhando os headers das mensagens em vez da routing key


Também configuramos uma fila de Retry, que ela que decide o tempo que a mensagem vai ficar na fila. Por exemplo pra quando o Portal estiver fora, ele fique na fila esperando X segundos para tentar de novo. Existem vários argumentos que voce pode adicionar nessa fila.


O Bindings serve como uma ponte, que voce liga os exchanges e diga a ele aonde que ele deve mandar as mensagens. Se não criar, o exchange nao manda nada.


O filme completo do que aconteceu no seu teste

Quando você publicou a mensagem na ifiscal.direct usando a Routing Key emission.retry.5s, você simulou exatamente o momento em que o Worker falhou na 1ª tentativa e mandou a nota para esperar 5 segundos:

1 - A mensagem entrou na ifiscal.direct com a etiqueta emission.retry.5s.
2 - A Exchange olhou o Binding e jogou ela na nfse.emission.retry.5s.
3 - Ela ficou parada lá 5 segundos (porque ninguém consome essa fila).
4 -Quando o x-message-ttl de 5000ms venceu, o RabbitMQ aplicou o x-dead-letter-exchange e o x-dead-letter-routing-key, jogando a mensagem de volta para a ifiscal.direct, agora com a etiqueta emission.process.
5 - A Exchange olhou o outro Binding e entregou a mensagem na nfse.emission, pronta para o Worker tentar processar pela 2ª vez.