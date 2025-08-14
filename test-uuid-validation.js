const { body, validationResult } = require('express-validator');
const express = require('express');

const app = express();
app.use(express.json());

// Teste de validação UUID
const testValidation = [
  body('responsavelId')
    .isUUID()
    .withMessage('ID do responsável deve ser válido')
];

app.post('/test', testValidation, (req, res) => {
  console.log('Dados recebidos:', req.body);
  
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('Erros de validação:', errors.array());
    return res.status(400).json({ errors: errors.array() });
  }
  
  res.json({ success: true, data: req.body });
});

app.listen(3001, () => {
  console.log('Servidor de teste rodando na porta 3001');
});