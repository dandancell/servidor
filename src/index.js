import express from 'express';
import dotenv from 'dotenv';
import { initializeApp } from 'firebase/app'; // Importa a função para inicializar o Firebase
import { getFirestore, doc, setDoc, getDoc, updateDoc, arrayUnion, collection } from 'firebase/firestore';;  // Importa o Firestore
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { v4 as uuidv4 } from 'uuid';


import authRoutes from './routes/auth.js';
import orderRoutes from './routes/orders.js';
import metricsRoutes from './routes/metrics.js';

dotenv.config();

const firebaseConfig = { 
  apiKey : "AIzaSyDsiAAZpuPeoTLwYSm4z_C1weiBXYW8UuM" , 
  authDomain: "delicias-da-cassia.firebaseapp.com",
  projectId: "delicias-da-cassia",
  storageBucket: "delicias-da-cassia.firebasestorage.app",
  messagingSenderId : "814753484147" , 
  IDdoaplicativo : "1:814753484147:web:f25cad3eaa4e3fd7b94906" , 
  measurementId : "G-R51FLPDRKM" 
};

// Inicializa o Firebase com a configuração
const app = express();
const firebaseApp = initializeApp(firebaseConfig); // Inicializa o Firebase
const db = getFirestore(firebaseApp); // Obtém a referência do Firestore

app.use(express.json());
app.use(helmet());
app.use(morgan('dev'));
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') || '*',
  credentials: true
}));

app.get('/', (_, res) => res.json({ ok: true, name: 'Delícias da Cássia API' }));
app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/metrics', metricsRoutes);

// Rota para buscar o documento "vendas" na coleção "delicias-da-cassia"
app.get('/pre-vendas/', async (_, res) => {
  try {
    const docRef = doc(db, '/Delicias Da Cassia', 'prevendas');
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      // Retorna os dados do documento "vendas"
      res.status(200).json({ message: 'Documento encontrado!', data: docSnap.data() });
    } else {
      // Documento não encontrado
      res.status(404).json({ error: 'Documento não encontrado!' });
    }
  } catch (error) {
    console.error('Erro ao acessar o Firestore:', error);
    res.status(500).json({ error: 'Erro ao acessar o Firestore' });
  }
});

app.get('/pre-venda/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Função para buscar o pedido dentro de um documento específico
    async function buscarEmDocumento(nomeDoc) {
      const docRef = doc(db, '/Delicias Da Cassia', nomeDoc);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const data = docSnap.data();

        if (data.vendas && Array.isArray(data.vendas)) {
          const pedido = data.vendas.find(p => p.id === id);
          if (pedido) return pedido;
        }
      }

      return null;
    }

    // Primeiro tenta buscar em "prevendas"
    let venda = await buscarEmDocumento('prevendas');

    // Se não encontrou, tenta buscar em "vendas"
    if (!venda) {
      venda = await buscarEmDocumento('vendas');
    }

    // Se encontrou em algum dos dois
    if (venda) {
      return res.status(200).json({ message: 'Pedido encontrado!', venda });
    }

    // Se não encontrou em nenhum
    res.status(404).json({ error: 'Pedido não encontrado em prevendas nem em vendas.' });

  } catch (error) {
    console.error('Erro ao acessar o Firestore:', error);
    res.status(500).json({ error: 'Erro ao acessar o Firestore' });
  }
});

app.get('/vendas', async (_, res) => {
  try {
    const docRef = doc(db, '/Delicias Da Cassia', 'vendas');
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      // Retorna os dados do documento "vendas"
      res.status(200).json({ message: 'Documento encontrado!', data: docSnap.data() });
    } else {
      // Documento não encontrado
      res.status(404).json({ error: 'Documento não encontrado!' });
    }
  } catch (error) {
    console.error('Erro ao acessar o Firestore:', error);
    res.status(500).json({ error: 'Erro ao acessar o Firestore' });
  }
});


function gerarIdNumerico(tamanho = 10) {
  let id = '';
  for (let i = 0; i < tamanho; i++) {
    id += Math.floor(Math.random() * 10); // Gera um número de 0 a 9
  }
  return id;
}


app.post('/pre-venda', async (req, res) => {
  try {
    // Dados enviados pelo cliente (nome, pagamento, total, cartLines, bairro, etc.)
    const { nome, pagamento, total, cartLines, bairro, rua, frete, Complemento, troco, tipo } = req.body;

    // Gerar um ID único para a venda
    const vendaId = gerarIdNumerico(); // Gerando o ID único

    // Referência ao documento "prevendas" no Firestore
    const docRef = doc(db, 'Delicias Da Cassia', 'prevendas');

    // Verifica se o documento "prevendas" já existe
    const docSnap = await getDoc(docRef);

    // Dados da venda com o ID único
    const venda = {
      id: vendaId,
      nome,
      pagamento,
      total,
      cartLines,
      bairro: bairro || '',
      rua: rua || '',
      frete: frete || '',
      Complemento: Complemento || '', 
      status: 'pendente',
      troco: troco || '',
      tipo: tipo || '',
      timestamp: new Date().toISOString() // Adiciona o timestamp da venda
    };

    // Se o documento "prevendas" já existir, adiciona a nova venda no array "vendas"
    if (docSnap.exists()) {
      await updateDoc(docRef, {
        vendas: arrayUnion(venda) // Adiciona a venda com o ID único ao array
      });

      res.status(200).json({
        message: 'Nova venda adicionada com sucesso!',
        data: venda,
        
      });
    } else {
      // Se o documento "prevendas" não existir, cria um novo documento com a venda
      await setDoc(docRef, {
        vendas: [venda] // Cria um novo documento com a venda
      });

      res.status(201).json({
        message: 'Documento criado com sucesso!',
        data: venda
      });
    }
  } catch (error) {
    console.error('Erro ao acessar o Firestore:', error);
    res.status(500).json({ error: 'Erro ao acessar o Firestore' });
  }
});

app.patch('/pre-venda/status/:id', async (req, res) => {
  try {
    const { id } = req.params;  // Recebe o id da URL
    const { novoStatus } = req.body;  // Recebe o novo status do corpo da requisição

    // Verifica se o ID e o novo status foram fornecidos
    if (!id || !novoStatus) {
      return res.status(400).json({ error: 'ID e novo status são obrigatórios.' });
    }

    // Referência ao documento "prevendas" no Firestore
    const docRef = doc(db, 'Delicias Da Cassia', 'prevendas');

    // Recupera o documento para verificar as vendas
    const docSnap = await getDoc(docRef);

    // Verifica se o documento existe
    if (docSnap.exists()) {
      // Obtem as vendas do documento
      let vendas = docSnap.data().vendas;

      // Encontra a venda com o id fornecido
      let venda = vendas.find(venda => venda.id === id);

      if (!venda) {
        return res.status(404).json({ error: 'Venda não encontrada.' });
      }

      // Atualiza o status da venda
      venda.status = novoStatus;

      // Atualiza o array de vendas no Firestore
      await updateDoc(docRef, {
        vendas: vendas
      });

      res.status(200).json({
        message: `Status da venda atualizado para "${novoStatus}" com sucesso!`,
        data: venda
      });
    } else {
      return res.status(404).json({ error: 'Documento de vendas não encontrado.' });
    }

  } catch (error) {
    console.error('Erro ao atualizar status no Firestore:', error);
    res.status(500).json({ error: 'Erro ao acessar o Firestore' });
  }
});




// Rota para deletar um pedido da coleção "prevendas" e movê-lo para "vendas"
app.delete('/pre-venda', async (req, res) => {
  try {
    const { id } = req.body; // ID do pedido a ser deletado

    // Referência ao documento "prevendas" no Firestore
    const docRef = doc(db, 'Delicias Da Cassia', 'prevendas');
    
    // Obtém os dados do documento "prevendas"
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      let vendas = docSnap.data().vendas || [];
      
      // Encontra o pedido com o ID fornecido
      const pedidoIndex = vendas.findIndex(venda => venda.id === id);

      if (pedidoIndex === -1) {
        return res.status(404).json({ error: 'Pedido não encontrado na pré-venda' });
      }

      // Remove o pedido da lista de pré-vendas
      const [pedidoRemovido] = vendas.splice(pedidoIndex, 1);

      // Atualiza a coleção "prevendas" no Firestore (remover o pedido)
      await updateDoc(docRef, {
        vendas: vendas
      });

      // Agora, adiciona o pedido na coleção "vendas"
      const docVendasRef = doc(db, 'Delicias Da Cassia', 'vendas');
      const docVendasSnap = await getDoc(docVendasRef);

      if (docVendasSnap.exists()) {
        // Adiciona o pedido removido à coleção "vendas"
        await updateDoc(docVendasRef, {
          vendas: arrayUnion(pedidoRemovido)
        });
      } else {
        // Se o documento "vendas" não existe, cria um novo
        await setDoc(docVendasRef, {
          vendas: [pedidoRemovido]
        });
      }

      res.status(200).json({
        message: 'Pedido movido com sucesso para a lista de vendas!',
        pedido: pedidoRemovido
      });
    } else {
      res.status(404).json({ error: 'Documento "prevendas" não encontrado' });
    }
  } catch (error) {
    console.error('Erro ao acessar o Firestore:', error);
    res.status(500).json({ error: 'Erro ao acessar o Firestore' });
  }
});


app.post('/vendas', async (req, res) => {
  try {
    // Dados enviados pelo cliente (nome, pagamento, total, cartLines, bairro, etc.)
    const { id, nome, pagamento, total, cartLines, bairro, rua, frete, Complemento, troco, status } = req.body;

    

    // Referência ao documento "prevendas" no Firestore
    const docRef = doc(db, 'Delicias Da Cassia', 'vendas');

    // Verifica se o documento "prevendas" já existe
    const docSnap = await getDoc(docRef);

    // Dados da venda com o ID único
    const venda = {
      id,
      nome,
      pagamento,
      total,
      cartLines,
      bairro: bairro || '',
      rua: rua || '',
      frete: frete || '',
      Complemento: Complemento || '', 
      status: status,
      troco: troco || '',
      timestamp: new Date().toISOString() // Adiciona o timestamp da venda
    };

    // Se o documento "prevendas" já existir, adiciona a nova venda no array "vendas"
    if (docSnap.exists()) {
      await updateDoc(docRef, {
        vendas: arrayUnion(venda) // Adiciona a venda com o ID único ao array
      });

      res.status(200).json({
        message: 'Nova venda adicionada com sucesso!',
        data: venda
      });
    } else {
      // Se o documento "prevendas" não existir, cria um novo documento com a venda
      await setDoc(docRef, {
        vendas: [venda] // Cria um novo documento com a venda
      });

      res.status(201).json({
        message: 'Documento criado com sucesso!',
        data: venda
      });
    }
  } catch (error) {
    console.error('Erro ao acessar o Firestore:', error);
    res.status(500).json({ error: 'Erro ao acessar o Firestore' });
  }
});

app.post('/estoque', async (req, res) => {
  try {
    const { itens, promo } = req.body;

    // Validação básica
    if (typeof itens !== 'object' || !promo ) {
      return res.status(400).json({ error: 'Formato de dados inválido. Esperado: itens, promo e branding.' });
    }

    // Referência ao documento "estoque"
    const docRef = doc(db, 'Delicias Da Cassia', 'estoque');

    const novoEstoque = {
      itens,
      promo,
      
    };

    // Grava ou sobrescreve o documento inteiro
    await setDoc(docRef, novoEstoque);

    res.status(200).json({
      message: 'Estoque atualizado com sucesso!',
      data: novoEstoque
    });

  } catch (error) {
    console.error('Erro ao atualizar o estoque:', error);
    res.status(500).json({ error: 'Erro ao atualizar o estoque' });
  }
});

app.post('/hours', async (req, res) => {
  try {
    const { branding } = req.body; // <-- ADICIONE ISSO AQUI!

    if (!branding || typeof branding !== 'object') {
      return res.status(400).json({ error: 'Campo branding inválido ou ausente.' });
    }

    const docRef = doc(db, 'Delicias Da Cassia', 'estoque');

    const updates = {};

    function isValorValido(valor) {
      if (valor === null || valor === undefined) return false;
      if (typeof valor === 'string' && valor.trim() === '') return false;
      if (Array.isArray(valor) && valor.length === 0) return false;
      return true;
    }

    if (isValorValido(branding.hours)) updates['branding.hours'] = branding.hours;
    if (isValorValido(branding.fechamento)) updates['branding.fechamento'] = branding.fechamento;
    if (isValorValido(branding.dias)) updates['branding.dias'] = branding.dias;
    if (isValorValido(branding.instagram)) updates['branding.instagram'] = branding.instagram;
    if (isValorValido(branding.location)) updates['branding.location'] = branding.location;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: 'Nenhum valor válido enviado para atualização.' });
    }

    await updateDoc(docRef, updates);

    res.status(200).json({
      message: 'Branding atualizado com sucesso!',
      updates
    });

  } catch (error) {
    console.error('Erro ao atualizar branding:', error);
    res.status(500).json({ error: 'Erro ao atualizar o campo branding.' });
  }
});


app.get('/estoque', async (_, res) => {
  try {
    const docRef = doc(db, '/Delicias Da Cassia', 'estoque');
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      // Retorna os dados do documento "vendas"
      res.status(200).json({ message: 'Documento encontrado!', data: docSnap.data() });
    } else {
      // Documento não encontrado
      res.status(404).json({ error: 'Documento não encontrado!' });
    }
  } catch (error) {
    console.error('Erro ao acessar o Firestore:', error);
    res.status(500).json({ error: 'Erro ao acessar o Firestore' });
  }
});

app.delete('/estoque', async (req, res) => {
  try {
    const { nome } = req.body; // ID do pedido a ser deletado

    // Referência ao documento "prevendas" no Firestore
    const docRef = doc(db, 'Delicias Da Cassia', 'estoque');
    
    // Obtém os dados do documento "prevendas"
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      let vendas = docSnap.data().vendas || [];
      
      // Encontra o pedido com o ID fornecido
      const pedidoIndex = vendas.findIndex(venda => venda.nome === nome);

      if (pedidoIndex === -1) {
        return res.status(404).json({ error: 'item não encontrado no estoque' });
      }

      // Remove o pedido da lista de pré-vendas
      const [pedidoRemovido] = vendas.splice(pedidoIndex, 1);

      // Atualiza a coleção "prevendas" no Firestore (remover o pedido)
      await updateDoc(docRef, {
        vendas: vendas
      });

      

      res.status(200).json({
        message: 'Pedido movido com sucesso para a lista de vendas!',
        pedido: pedidoRemovido
      });
    } else {
      res.status(404).json({ error: 'Documento "prevendas" não encontrado' });
    }
  } catch (error) {
    console.error('Erro ao acessar o Firestore:', error);
    res.status(500).json({ error: 'Erro ao acessar o Firestore' });
  }
});

app.patch('/estoque/update-item', async (req, res) => {
  try {
    const { nome, disponivel } = req.body;

    if (typeof nome !== 'string' || typeof disponivel !== 'boolean') {
      return res.status(400).json({ error: 'Dados inválidos' });
    }

    const docRef = doc(db, 'Delicias Da Cassia', 'estoque');
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      return res.status(404).json({ error: 'Documento de estoque não encontrado' });
    }

    const estoqueData = docSnap.data();

    const novosItens = {
      ...(estoqueData.itens || {}),
      [nome]: disponivel
    };

    await updateDoc(docRef, { itens: novosItens });

    res.status(200).json({ message: 'Item atualizado com sucesso' });
  } catch (error) {
    console.error('Erro ao atualizar item do estoque:', error);
    res.status(500).json({ error: 'Erro interno do servidor' });
  }
});


app.patch('/status-recusado/:id', async (req, res) => {
  const { id } = req.params;
  const { motivo } = req.body;

  if (!id || !motivo) {
    return res.status(400).json({ error: 'ID e motivo são obrigatórios.' });
  }

  try {
    const prevendaRef = doc(db, 'Delicias Da Cassia', 'prevendas');
    const prevendaSnap = await getDoc(prevendaRef);

    if (!prevendaSnap.exists()) {
      return res.status(404).json({ error: 'Documento prevendas não encontrado.' });
    }

    let vendasPrev = prevendaSnap.data().vendas || [];

    const index = vendasPrev.findIndex(v => v.id === id);

    if (index === -1) {
      return res.status(404).json({ error: 'Pedido não encontrado em prevendas.' });
    }

    const pedido = vendasPrev[index];

    // Atualiza status e adiciona motivo
    pedido.status = 'recusado';
    pedido.motivoRecusa = motivo;
    pedido.timestampRecusa = new Date().toISOString();

    // Remove da lista de prevendas
    vendasPrev.splice(index, 1);
    await updateDoc(prevendaRef, { vendas: vendasPrev });

    // Adiciona na lista de vendas
    const vendasRef = doc(db, 'Delicias Da Cassia', 'vendas');
    const vendasSnap = await getDoc(vendasRef);

    if (vendasSnap.exists()) {
      await updateDoc(vendasRef, {
        vendas: arrayUnion(pedido)
      });
    } else {
      await setDoc(vendasRef, {
        vendas: [pedido]
      });
    }

    return res.status(200).json({ message: 'Pedido recusado e movido com sucesso!', pedido });

  } catch (error) {
    console.error('Erro ao recusar pedido:', error);
    return res.status(500).json({ error: 'Erro interno ao recusar pedido.' });
  }
});


const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});
