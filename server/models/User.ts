import { DataTypes, Model, Optional } from 'sequelize';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { sequelize } from '../database.js';

// Интерфейс для атрибутов пользователя
interface UserAttributes {
  id: number;
  email: string;
  password: string;
  apiKeys: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// Интерфейс для создания пользователя
interface UserCreationAttributes extends Optional<UserAttributes, 'id' | 'apiKeys' | 'createdAt' | 'updatedAt'> {}

// Класс пользователя
class User extends Model<UserAttributes, UserCreationAttributes> implements UserAttributes {
  public id!: number;
  public email!: string;
  public password!: string;
  public apiKeys!: string;

  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;

  // Метод для проверки пароля
  async validatePassword(password: string): Promise<boolean> {
    return bcrypt.compare(password, this.password);
  }

  // Шифрование API ключей
  static encryptApiKeys(keys: any, secretKey: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(secretKey.padEnd(32).slice(0, 32)), iv);
    let encrypted = cipher.update(JSON.stringify(keys), 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return JSON.stringify({
      iv: iv.toString('hex'),
      data: encrypted
    });
  }

  // Дешифровка API ключей
  decryptApiKeys(secretKey: string): any {
    try {
      const encryptedData = JSON.parse(this.apiKeys);
      const iv = Buffer.from(encryptedData.iv, 'hex');
      const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(secretKey.padEnd(32).slice(0, 32)), iv);
      let decrypted = decipher.update(encryptedData.data, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return JSON.parse(decrypted);
    } catch (error) {
      console.error('Ошибка дешифровки API ключей:', error);
      return {};
    }
  }
}

// Инициализация модели
User.init({
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true
    }
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false
  },
  apiKeys: {
    type: DataTypes.TEXT,
    allowNull: false,
    defaultValue: '{}'
  }
}, {
  sequelize,
  modelName: 'User',
  tableName: 'users',
  timestamps: true
});

export default User;