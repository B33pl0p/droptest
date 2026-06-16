import app from './src/app';

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Drop Answer Checker Backend is running on http://localhost:${PORT}`);
});
