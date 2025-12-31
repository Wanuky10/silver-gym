import app from './src/app.js';
import dotenv from 'dotenv';

dotenv.config();
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`🚀 Silver Gym Server running on http://localhost:${PORT}`);
});