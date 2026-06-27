require('dotenv').config();

const app              = require('./app');
const { sequelize }    = require('./models');

const PORT = parseInt(process.env.PORT || '3000', 10);

const start = async () => {
  try {
    await sequelize.authenticate();
    console.log('✔ Database connection established.');

    // Sync models without force-dropping tables (seed script handles initial data)
    await sequelize.sync({ alter: false });
    console.log('✔ Database models synced.');

    app.listen(PORT, '0.0.0.0', () => {
      console.log(`✔ Server listening on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error('✘ Failed to start server:', err.message);
    process.exit(1);
  }
};

start();
