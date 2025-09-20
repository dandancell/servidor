import mongoose from 'mongoose';

const MONGODB_URI = 'mongodb+srv://cassia:<34471661>@deliciasdacassia.8kh7cjl.mongodb.net/?retryWrites=true&w=majority&appName=DeliciasDaCassia'


mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('Conexão bem-sucedida ao MongoDB!');
  })
  .catch((error) => {
    console.error('Erro ao conectar no MongoDB:', error);
  });
