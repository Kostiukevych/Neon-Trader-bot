import { sequelize, initDatabase } from './database.js';
import User from './models/User.js';
import bcrypt from 'bcryptjs';

async function init() {
  console.log('🚀 Инициализация базы данных...');

  try {
    // Инициализируем подключение к БД
    await initDatabase();
    console.log('✅ Связь с SQLite установлена');

    // Синхронизируем модели
    await sequelize.sync({ force: false });
    console.log('✅ Модели синхронизированы');

    // Проверяем, существует ли тестовый пользователь
    const testUser = await User.findOne({ where: { email: 'test@test.com' } });

    if (!testUser) {
      // Создаем тестового пользователя с bcryptjs
      const salt = bcrypt.genSaltSync(10);
      const hashedPassword = bcrypt.hashSync('test123', salt);

      await User.create({
        email: 'test@test.com',
        password: hashedPassword,
        trialStartDate: new Date(),
        apiKeys: '{}'
      });

      console.log('✅ Тестовый пользователь создан: test@test.com / test123');
    } else {
      console.log('ℹ️ Тестовый пользователь уже существует');
    }

    // Создаем админа (опционально)
    const adminUser = await User.findOne({ where: { email: 'admin@example.com' } });

    if (!adminUser) {
      const salt = bcrypt.genSaltSync(10);
      const hashedPassword = bcrypt.hashSync('admin123', salt);

      await User.create({
        email: 'admin@example.com',
        password: hashedPassword,
        trialStartDate: new Date(),
        apiKeys: '{}'
      });

      console.log('✅ Администратор создан: admin@example.com / admin123');
    }

    console.log('✅ База данных готова к работе');
    console.log('\n📝 Тестовые учетные записи:');
    console.log('   test@test.com / test123');
    console.log('   admin@example.com / admin123');

  } catch (error) {
    console.error('❌ Ошибка инициализации БД:', error);
  } finally {
    await sequelize.close();
    process.exit(0);
  }
}

init().catch(console.error);