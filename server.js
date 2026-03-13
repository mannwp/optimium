import express from "express";
import multer from "multer";
import sharp from "sharp";
import fs from "fs";
import path from "path";

import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";

const app = express();
const PORT = 3000;

const upload = multer({ dest: "uploads/" });

/* -------------------- Swagger Setup -------------------- */

const swaggerOptions = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Image Upload API",
      version: "1.0.0",
      description: "Upload and optimize images (WebP/AVIF)",
    },
  },
  apis: ["./server.js"], // file to scan for docs
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);

app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

/* -------------------- Routes -------------------- */

/**
 * @swagger
 * /upload:
 *   post:
 *     summary: Upload and optimize image
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: Optimized image info
 */
app.post("/upload", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const inputPath = req.file.path;
    const format = "webp"; // change to avif if needed

    const outputFileName = `${Date.now()}.${format}`;
    const outputPath = path.join("optimized", outputFileName);

    await sharp(inputPath)
      .rotate()
      .resize(1920)
      .toFormat(format, { quality: 80 })
      .toFile(outputPath);

    fs.unlinkSync(inputPath);

    res.json({
      message: "Image optimized successfully",
      file: outputFileName,
      url: `/optimized/${outputFileName}`,
    });
  } catch (error) {
    res.status(500).json({ error: "Processing failed" });
  }
});

app.use("/optimized", express.static("optimized"));

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Swagger docs at http://localhost:${PORT}/docs`);
});
