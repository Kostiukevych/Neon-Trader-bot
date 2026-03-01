import { Sequelize } from 'sequelize';

// Создаем подключение к SQLite
export const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './data.db', // Файл создастся сам в корне проекта
  logging: false        // Чтобы не спамить в консоль логами SQL
});

export const initDatabase = async () => {
  try {
    await sequelize.authenticate();
    // sync() создаст таблицы, если их еще нет
    await sequelize.sync({ alter: true }); 
    console.log('📡 Связь с SQLite установлена.');
  } catch (error) {
    console.error('❌ Ошибка подключения к базе:', error);
  }
};
