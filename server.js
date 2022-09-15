const express = require('express');
const app = express();
app.use("/", express.static('dist'));

const port = process.env.PORT || 9999;
app.listen(port, () => {
	console.log(`🚀 App launched on http://localhost:${port} 🚀`);
})
