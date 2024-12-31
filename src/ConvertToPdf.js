const CloudConvert = require('cloudconvert');
const fs = require('fs');

// Initialize CloudConvert with your API key
const cloudconvert = new CloudConvert('YOUR_API_KEY');

async function convertToPDF(inputFilePath) {
  try {
    // Upload the file to CloudConvert
    const upload = await cloudconvert.jobs.create({
      "tasks": {
        "import-1": {
          "operation": "import/url",
          "url": `file://${inputFilePath}`
        },
        "convert-1": {
          "operation": "convert",
          "input": "import-1",
          "output_format": "pdf"
        },
        "export-1": {
          "operation": "export/url",
          "input": "convert-1"
        }
      }
    });

    // Wait for the conversion to complete
    const jobId = upload.id;
    const result = await cloudconvert.jobs.wait(jobId);

    // Download the converted PDF
    const file = result.tasks.find(task => task.name === 'export-1');
    const response = await cloudconvert.download(file.result.files[0].url);

    // Save the converted PDF to a file
    fs.writeFileSync('converted.pdf', response);

    console.log('Conversion successful!');
  } catch (error) {
    console.error('Error during conversion:', error);
  }
}

convertToPDF('path/to/your/document.docx');
