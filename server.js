const express = require('express');
const app = express();
const PORT = 3000;
const path = require('path');

// Servir archivos estáticos
app.use('/pdfs', express.static(path.join(__dirname, 'public/pdfs')));

// Middleware para leer JSON en las peticiones
app.use(express.json());

const PDFDocument = require('pdfkit');
const fs = require('fs');

function generarPDF(ticket) {
    const fileName = `ticket_${Date.now()}.pdf`;
    const filePath = `./public/pdfs/${fileName}`;

    const doc = new PDFDocument();

    doc.pipe(fs.createWriteStream(filePath));

    doc.fontSize(18).text('TICKET DE ESTACIONAMIENTO', { align: 'center' });

    doc.moveDown();
    doc.fontSize(12).text(`Matrícula: ${ticket.nb_plate}`);
    doc.text(`Delegación: ${ticket.delegation_code}`);
    doc.text(`Zona: ${ticket.code_zone}`);
    doc.text(`Minutos: ${ticket.paid_minutes}`);
    doc.text(`Importe: ${ticket.total_amount} €`);
    doc.text(`Inicio: ${ticket.start_date}`);
    doc.text(`Fin: ${ticket.end_date}`);

    doc.end();

    return fileName;
}

// El JSON que quieres devolver
const dataReal = {
    "success": true,
    "data": {
        "delegation": [
            {
                "id": "15",
                "name": "Coruña"
            }
        ],
        "vehicles": [
            { "id": 1, "label": "Coche" },
            { "id": 2, "label": "Motocicleta" },
            { "id": 3, "label": "Furgoneta" }
        ],
        "zones": [
            {
                "id": 1,
                "label": "General",
                "minMinutes": 30,
                "maxMinutes": 120,
                "rateStepMinutes": 5,
                "rateStepPrice": 0.05,
                "rates": [
                    { "minutes": 30, "price": 0.30 },
                    { "minutes": 38, "price": 0.35 },
                    { "minutes": 45, "price": 0.40 },
                    { "minutes": 50, "price": 0.45 },
                    { "minutes": 55, "price": 0.55 },
                    { "minutes": 60, "price": 0.60 },
                    { "minutes": 65, "price": 0.65 },
                    { "minutes": 75, "price": 0.70 },
                    { "minutes": 80, "price": 0.75 },
                    { "minutes": 85, "price": 0.80 },
                    { "minutes": 90, "price": 0.85 },
                    { "minutes": 95, "price": 0.90 },
                    { "minutes": 100, "price": 0.95 },
                    { "minutes": 105, "price": 1.00 },
                    { "minutes": 110, "price": 1.05 },
                    { "minutes": 115, "price": 1.10 },
                    { "minutes": 120, "price": 1.15 }
                ]
            },
            {
                "id": 2,
                "label": "Corta duración",
                "minMinutes": 30,
                "maxMinutes": 60,
                "rateStepMinutes": 5,
                "rateStepPrice": 0.05,
                "rates": [
                    { "minutes": 30, "price": 0.40 },
                    { "minutes": 36, "price": 0.45 },
                    { "minutes": 42, "price": 0.50 },
                    { "minutes": 48, "price": 0.55 },
                    { "minutes": 54, "price": 0.60 },
                    { "minutes": 60, "price": 0.65 },
                    { "minutes": 65, "price": 0.70 }
                ]
            },
            {
                "id": 3,
                "label": "Estacionamiento express",
                "minMinutes": 10,
                "maxMinutes": 20,
                "rateStepMinutes": 5,
                "rateStepPrice": 0.05,
                "rates": [
                    { "minutes": 10, "price": 0.20 },
                    { "minutes": 15, "price": 0.30 },
                    { "minutes": 20, "price": 0.40 }
                ]
            }
        ],
        "complaints": [
            {
                "id": 1,
                "label": "Sobrepaso",
                "price": 1.5,
                "maxMinutes": 60,
                "minMinutes": null,
                "description": "Hasta 60 min. desde la hora de fin de ticket"
            },
            {
                "id": 2,
                "label": "Sobrepaso",
                "price": 3,
                "maxMinutes": 120,
                "minMinutes": 60,
                "description": "Entre 60 y 120 min. desde la hora de fin de ticket"
            },
            {
                "id": 3,
                "label": "Sin ticket",
                "price": 6,
                "maxMinutes": 60,
                "minMinutes": null,
                "description": "Hasta 60 min. desde la hora de la denuncia"
            }
        ],
        "schedules": {
            "sunday": {
                "free": true,
                "label": "Domingos"
            },
            "saturday": {
                "label": "Sábados",
                "periods": [
                    { "to": "14:00", "from": "10:00", "name": "Mañanas" }
                ]
            },
            "weekdays": {
                "label": "Lunes a Viernes",
                "periods": [
                    { "to": "14:00", "from": "10:00", "name": "Mañanas" },
                    { "to": "20:00", "from": "16:00", "name": "Tardes" }
                ]
            }
        }
    }
};

// --- DATOS DE PRUEBA: DENUNCIA EXISTENTE ---
// Guardamos una denuncia ficticia para la delegación 15
const denunciaPrueba = {
    delegation_code: "15",
    complaint_number: "DENUNCIADO",
    nb_plate: "1434FADC",
    date: "2026-05-27T22:15:00Z", // Formato RFC 3339 / ISO 8601
    zone: "Corta duración",
    amount: 6.00
};

// --- ENDPOINT 1: OBTENER CONFIGURACIÓN DE DELEGACIÓN ---
app.post('/api/delegation', (req, res) => {
    const { delegation_code } = req.body;
    if (delegation_code == 15) {
        console.log(`📢 Petición recibida para delegación con código: ${delegation_code}`);
        return res.status(200).json(dataReal);
    } else {
        return res.status(404).json({ success: false, message: "Delegación no encontrada." });
    }
});

// --- ENDPOINT 2: RECIBIR Y LOGUEAR TICKET DE LA APP MÓVIL ---
app.post('/api/ticket', (req, res) => {
    // Extraemos la información que envía la app móvil
    const ticket = req.body;

    
    // Generar PDF
    const pdfFileName = generarPDF(ticket);

    const pdfUrl = `http://localhost:${PORT}/pdfs/${pdfFileName}`;


    console.log("\n====================================");
    console.log("🎟️ ¡NUEVO TICKET RECIBIDO DESDE LA APP!");
    console.log("====================================");
    console.log(`🚗 Matrícula:      ${ticket.nb_plate}`);
    console.log(`📍 Delegación ID:  ${ticket.delegation_code}`);
    console.log(`🎨 Zona Código:    ${ticket.code_zone}`);
    console.log(`⏱️ Minutos Pagados: ${ticket.paid_minutes} min`);
    console.log(`💰 Importe Total:   ${ticket.total_amount}`);
    console.log(`🏢 Proveedor:      ${ticket.provider}`);
    console.log(`📅 Creación:       ${ticket.creation_date}`);
    console.log(`⏳ Inicio Ticket:  ${ticket.start_date}`);
    console.log(`⌛ Fin Ticket:     ${ticket.end_date}`);
    console.log("====================================\n");

    // Si quieres ver el JSON crudo tal cual llegó, descomenta la siguiente línea:
    // console.log("JSON Crudo:", JSON.stringify(ticket, null, 2));

    // Respondemos a la app móvil que el ticket se ha procesado correctamente
    return res.status(200).json({
        success: true,
        message: "Ticket recibido y registrado en el servidor correctamente.",
        received_at: new Date().toISOString(),
        pdf_url: pdfUrl
    });
});

// --- ENDPOINT 3: CHEQUEAR SI EXISTE DENUNCIA (CON DETALLES) ---
app.post('/api/complaint/check', (req, res) => {
    const { delegation_code, complaint_number } = req.body;

    console.log(`🔎 Verificando denuncia... Num: [${complaint_number}] | Delegación: [${delegation_code}]`);

    // Validación
    const existeDenuncia = (
        delegation_code == denunciaPrueba.delegation_code && 
        complaint_number === denunciaPrueba.complaint_number
    );

    if (existeDenuncia) {
        console.log(`✅ Resultado: La denuncia ${complaint_number} EXISTE. Enviando detalles...`);
        
        // Si existe, devolvemos true junto con los datos de la denuncia
        return res.status(200).json({
            success: true,
            exists: true,
            message: "La denuncia ha sido encontrada.",
            complaint: {
                complaint_number: denunciaPrueba.complaint_number,
                nb_plate: denunciaPrueba.nb_plate,
                date: denunciaPrueba.date, // Enviado en formato RFC 3339
                zone: denunciaPrueba.zone,
                amount: denunciaPrueba.amount
            }
        });
    } else {
        console.log(`❌ Resultado: La denuncia no existe en el sistema.`);
        return res.status(200).json({
            success: true,
            exists: false,
            message: "No se encontró ninguna denuncia con los datos provistos.",
            complaint: null
        });
    }
});

// --------------------------------------------------
// HISTORIAL DE TICKETS (últimos 15)
// --------------------------------------------------
app.post('/api/ticket/history', (req, res) => {

    const tickets = [];

    for (let i = 0; i < 15; i++) {

        const fecha = new Date();
        fecha.setDate(fecha.getDate() - i);

        tickets.push({
            ticket_id: `TCK-${1000 + i}`,
            nb_plate: "1234ABC",
            creation_date: fecha.toISOString(),
            code_zone: i % 2 === 0 ? "General" : "Corta duración",
            total_amount: Number((Math.random() * 2 + 0.5).toFixed(2)),
            pdf_url: `http://localhost:${PORT}/pdfs/ticket_demo_${i}.pdf`
        });
    }

    return res.status(200).json({
        success: true,
        tickets
    });
});


// --------------------------------------------------
// HISTORIAL DE DENUNCIAS (últimas 15)
// --------------------------------------------------
app.post('/api/complaint/history', (req, res) => {

    const complaints = [];

    for (let i = 0; i < 15; i++) {

        const fecha = new Date();
        fecha.setDate(fecha.getDate() - i);

        complaints.push({
            complaint_number: `DEN-${5000 + i}`,
            nb_plate: "1234ABC",
            date: fecha.toISOString(),
            zone: i % 2 === 0 ? "General" : "Corta duración",
            amount: i % 3 === 0 ? 6.00 : 3.00,
            status: i % 2 === 0 ? "PENDIENTE" : "PAGADO"
        });
    }

    return res.status(200).json({
        success: true,
        complaints
    });
});

// --- ENDPOINT 4: PAGAR LA DENUNCIA (CON CASO ÉXITO Y ERROR) ---
app.post('/api/complaint/pay', (req, res) => {
    const { 
        delegation_code, 
        complaint_number, 
        nb_plate, 
        amount,
        payment_method,
        card_brand,
        last_4_digits
    } = req.body;

    // Disparador de error simulado:
    // Si los últimos 4 dígitos de la tarjeta son "6666" o el número de denuncia es "DENUNCIA_ERROR", simularemos un fallo.
    const simularError = (last_4_digits === "6666" || complaint_number === "DENUNCIA_ERROR");

    if (simularError) {
        console.log("\n====================================");
        console.log("❌ 🔴 PAGO DENEGADO POR LA PASARELA (REDSYS)");
        console.log("====================================");
        console.log(`🔎 Denuncia Núm:   ${complaint_number}`);
        console.log(`🚗 Matrícula:      ${nb_plate}`);
        console.log(`💰 Intento de:     ${amount} EUR`);
        console.log(`💳 Tarjeta Falsa:  ${card_brand || 'Visa'} (**** **** **** ${last_4_digits})`);
        console.log("------------------------------------");
        console.log("⚠️ Estado Redsys:  0190 (Transacción denegada / Denegación coorporativa)");
        console.log("====================================\n");

        // Devolvemos HTTP 200 (porque el servidor respondió bien), pero con success: false y el código de error de Redsys
        return res.status(200).json({
            success: false,
            message: "El pago no pudo ser procesado. Tarjeta denegada o fondos insuficientes.",
            error_details: {
                response_code: "0190", // Código Redsys para denegación genérica
                reason: "Denegación del emisor de la tarjeta",
                timestamp: new Date().toISOString()
            }
        });
    }

    // --- CASO DE ÉXITO (Cualquier otra tarjeta/datos) ---
    const ds_authorisation_code = Math.floor(100000 + Math.random() * 900000).toString();
    const ds_order = "REQ" + Math.floor(100000000 + Math.random() * 900000000).toString();

    console.log("\n====================================");
    console.log("💳 🔴 PAGO PROCESADO CON ÉXITO (REDSYS)");
    console.log("====================================");
    console.log(`🔎 Denuncia Núm:   ${complaint_number}`);
    console.log(`🚗 Matrícula:      ${nb_plate}`);
    console.log(`💰 Importe:        ${amount} EUR`);
    console.log(`⚙️ Ds_AuthCode:    ${ds_authorisation_code}`);
    console.log("✅ Estado Redsys:  0000 (Transacción Autorizada)");
    console.log("====================================\n");

    return res.status(200).json({
        success: true,
        message: "Pago procesado y denuncia anulada/pagada con éxito en Redsys.",
        payment_details: {
            transaction_id: ds_order,
            authorisation_code: ds_authorisation_code,
            response_code: "0000",
            amount_paid: amount,
            payment_date: new Date().toISOString(),
            receipt_url: `https://sis.redsys.es/mock_receipt/${ds_order}`
        }
    });
});

// Arrancar el servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});