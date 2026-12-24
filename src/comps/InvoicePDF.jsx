
import jsPDF from "jspdf";
import logoUrl from "../assets/logo_favicon.png";
import watermarkLogoUrl from "../assets/logo.png";

// ==========================================
// COMPANY DETAILS
// ==========================================

const COMPANY = {
    name: "THE INDIAN JOURNEY",
    address: [
        "214, 10 Biz Park, Next to Symbiosis Law College",
        "Viman Nagar",
        "Pune",
    ],
    gstin: "27ANZPM9356R1ZF",
    state: "Maharashtra",
    stateCode: "27",

    bankName: "YES BANK",
    accountNo: "058583800000034",
    branch: "Amanora",
    ifsc: "YESB0000585",
};

// ==========================================
// FORMAT HELPERS
// ==========================================

const formatCurrency = (value) => {
    const amount = Number(value) || 0;

    return amount.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
};

const formatDate = (value) => {
    if (!value) return "-";

    const dateOnly = String(value).match(
        /^(\d{4})-(\d{2})-(\d{2})$/
    );

    let date;

    if (dateOnly) {
        date = new Date(
            Number(dateOnly[1]),
            Number(dateOnly[2]) - 1,
            Number(dateOnly[3])
        );
    } else {
        date = new Date(value);
    }

    if (Number.isNaN(date.getTime())) {
        return String(value);
    }

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

// ==========================================
// NUMBER TO WORDS
// ==========================================

const numberToWords = (number) => {
    const ones = [
        "",
        "One",
        "Two",
        "Three",
        "Four",
        "Five",
        "Six",
        "Seven",
        "Eight",
        "Nine",
        "Ten",
        "Eleven",
        "Twelve",
        "Thirteen",
        "Fourteen",
        "Fifteen",
        "Sixteen",
        "Seventeen",
        "Eighteen",
        "Nineteen",
    ];

    const tens = [
        "",
        "",
        "Twenty",
        "Thirty",
        "Forty",
        "Fifty",
        "Sixty",
        "Seventy",
        "Eighty",
        "Ninety",
    ];

    const convertBelowThousand = (num) => {
        let result = "";

        if (num >= 100) {
            result += ones[Math.floor(num / 100)] + " Hundred ";
            num %= 100;
        }

        if (num >= 20) {
            result += tens[Math.floor(num / 10)] + " ";
            num %= 10;
        }

        if (num > 0) {
            result += ones[num] + " ";
        }

        return result;
    };

    const convert = (num) => {
        if (num === 0) return "Zero";

        let result = "";

        const crore = Math.floor(num / 10000000);
        num %= 10000000;

        const lakh = Math.floor(num / 100000);
        num %= 100000;

        const thousand = Math.floor(num / 1000);
        num %= 1000;

        if (crore) {
            result += convertBelowThousand(crore) + "Crore ";
        }

        if (lakh) {
            result += convertBelowThousand(lakh) + "Lakh ";
        }

        if (thousand) {
            result += convertBelowThousand(thousand) + "Thousand ";
        }

        if (num) {
            result += convertBelowThousand(num);
        }

        return result.trim();
    };

    const rupees = Math.floor(number);
    const paise = Math.round((number - rupees) * 100);

    let words = convert(rupees) + " Rupees";

    if (paise > 0) {
        words += " and " + convert(paise) + " Paise";
    }

    return words + " Only";
};

const amountInWords = (amount) => {
    return (
        "INR " +
        numberToWords(
            Math.round(Number(amount) * 100) / 100
        )
    );
};

// ==========================================
// LOAD IMAGE
// ==========================================

const loadImageAsDataUrl = (url) => {
    return new Promise((resolve, reject) => {
        const image = new Image();

        image.onload = () => {
            const canvas = document.createElement("canvas");

            canvas.width = image.naturalWidth;
            canvas.height = image.naturalHeight;

            const context = canvas.getContext("2d");

            context.drawImage(
                image,
                0,
                0,
                canvas.width,
                canvas.height
            );

            resolve(canvas.toDataURL("image/png"));
        };

        image.onerror = () => {
            reject(new Error("Unable to load invoice logo"));
        };

        image.src = url;
    });
};

// ==========================================
// GET AMOUNT FROM RECORD
// ==========================================

const getAmount = (value) => {
    if (
        value === undefined ||
        value === null ||
        value === ""
    ) {
        return null;
    }

    const amount = Number(
        String(value).replace(/,/g, "")
    );

    return Number.isFinite(amount) ? amount : null;
};

// ==========================================
// MAIN PDF FUNCTION
// ==========================================

const drawInvoicePDF = async (record) => {
    try {
        if (!record) {
            throw new Error("Invoice record not found");
        }

        const doc = new jsPDF({
            orientation: "portrait",
            unit: "mm",
            format: "a4",
        });

        const pageWidth = 210;
        const pageHeight = 297;

        // --------------------------------------
        // INVOICE DATA
        // --------------------------------------

        const invoiceNo = record.invoiceNum || "-";

        const invoiceDate = formatDate(
            record.dateofBooking
        );

        const journeyDate = formatDate(
            record.dateOfJourney
        );

        const passengerName =
            record.passengerName || "-";

        const travelType =
            record.travelType || "-";

        const pnr =
            record.PNR || "-";

        const departureCity =
            record.depCity || "-";

        const arrivalCity =
            record.arrCity || "-";

        const serviceName =
            record.description ||
            record.service ||
            "Travel Services";

        const markup =
            getAmount(record.markup) ?? 0;

        // --------------------------------------
        // GST CALCULATION
        // GST applies ONLY to markup.
        // --------------------------------------

        const cgst =
            Math.round(markup * 0.03 * 100) / 100;

        const sgst =
            Math.round(markup * 0.03 * 100) / 100;

        const gstAmount = cgst + sgst;

        // --------------------------------------
        // MAIN FEE CALCULATION
        // --------------------------------------

        let mainFee =
            getAmount(record.netAmount) ??
            getAmount(record.netamount) ??
            getAmount(record.net_amount) ??
            getAmount(record.baseAmount) ??
            getAmount(record.amount);

        // If main fee is missing or zero,
        // derive it from totalAmount when possible.
        //
        // Expected formula:
        // Total = Main Fee + Markup + CGST + SGST

        const apiTotal = getAmount(record.totalAmount);

        if (
            (mainFee === null || mainFee === 0) &&
            apiTotal !== null
        ) {
            const calculatedFee =
                apiTotal - markup - gstAmount;

            if (calculatedFee >= 0) {
                mainFee = calculatedFee;
            }
        }

        if (mainFee === null) {
            mainFee = 0;
        }

        const subtotal = mainFee + markup;
        const grandTotal = subtotal + gstAmount;

        // --------------------------------------
        // LOAD TWO DIFFERENT LOGOS
        // --------------------------------------

        const headerLogo = await loadImageAsDataUrl(
            logoUrl
        );

        const watermarkLogo = await loadImageAsDataUrl(
            watermarkLogoUrl
        );

        // --------------------------------------
        // WATERMARK
        // Draw before invoice content.
        // --------------------------------------

        try {
            doc.saveGraphicsState();

            doc.setGState(
                new doc.GState({
                    opacity: 0.08,
                })
            );

            const watermarkWidth = 120;
            const watermarkHeight = 60;

            doc.addImage(
                watermarkLogo,
                "PNG",
                (pageWidth - watermarkWidth) / 2,
                (pageHeight - watermarkHeight) / 2,
                watermarkWidth,
                watermarkHeight
            );

            doc.restoreGraphicsState();
        } catch (error) {
            console.warn("Watermark error:", error);
        }

        // --------------------------------------
        // DRAWING HELPERS
        // --------------------------------------

        const line = (x1, y1, x2, y2) => {
            doc.setDrawColor(50, 50, 50);
            doc.setLineWidth(0.25);
            doc.line(x1, y1, x2, y2);
        };

        const text = (value, x, y, options = {}) => {
            doc.setFont(
                "helvetica",
                options.bold ? "bold" : "normal"
            );

            doc.setFontSize(options.size || 8);
            doc.setTextColor(25, 25, 25);

            doc.text(String(value ?? "-"), x, y, {
                align: options.align || "left",
            });
        };

        const rect = (x, y, width, height) => {
            doc.setDrawColor(50, 50, 50);
            doc.setLineWidth(0.25);
            doc.rect(x, y, width, height);
        };

        // Draw normal label and bold value separately.
        const labelValue = (
            label,
            value,
            x,
            y,
            size = 8
        ) => {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(size);
            doc.setTextColor(25, 25, 25);

            doc.text(label, x, y);

            const labelWidth = doc.getTextWidth(label);

            doc.setFont("helvetica", "bold");
            doc.setFontSize(size);

            doc.text(String(value ?? "-"), x + labelWidth, y);
        };

        // ======================================
        // HEADER
        // ======================================

        text("Bill Of Supply", 105, 11, {
            bold: true,
            size: 13,
            align: "center",
        });

        // Header logo
        doc.addImage(
            headerLogo,
            "PNG",
            13,
            17,
            19,
            27
        );

        text(COMPANY.name, 36, 20, {
            bold: true,
            size: 10,
        });

        text(COMPANY.address[0], 36, 25);
        text(COMPANY.address[1], 36, 29);
        text(COMPANY.address[2], 36, 33);

        text(`GSTIN/UIN: ${COMPANY.gstin}`, 36, 37);

        text(
            `State Name: ${COMPANY.state}, Code: ${COMPANY.stateCode}`,
            36,
            41
        );

        // Right header
        // Right header

        text("Invoice No.", 116, 19, {
            bold: true,
        });

        text("Dated", 162, 19, {
            bold: true,
        });

        text(invoiceNo, 116, 25, {
            bold: true,
        });

        text(invoiceDate, 162, 25, {
            bold: true,
        });

        // Header border and divider
        rect(10, 14, 190, 32);

        line(110, 14, 110, 46);
        line(155, 14, 155, 46);

        // ======================================
        // BUYER + TERMS OF DELIVERY
        // ======================================

        rect(10, 46, 190, 29);
        line(110, 46, 110, 75);

        // Left column: Buyer
        text("Buyer (Bill to)", 12, 51, {
            bold: true,
        });

        text(passengerName, 12, 57, {
            bold: true,
            size: 9,
        });

        text(
            `State Name: ${COMPANY.state}, Code: ${COMPANY.stateCode}`,
            12,
            68
        );

        // Right column: Terms of Delivery
        text("Terms of Delivery", 112, 51, {
            bold: true,
            size: 8,
        });

        // ======================================
        // ITEMS TABLE
        // ======================================

        const tableTop = 75;
        const tableBottom = 155;

        rect(
            10,
            tableTop,
            190,
            tableBottom - tableTop
        );

        line(22, tableTop, 22, tableBottom);
        line(142, tableTop, 142, tableBottom);
        line(165, tableTop, 165, tableBottom);

        text("Sl", 13, 80, {
            bold: true,
        });

        text("Description of Goods and Services", 80, 82, {
            bold: true,
            align: "center",
        });

        text("HSN/SAC", 153, 81, {
            bold: true,
            align: "center",
        });

        text("Amount", 182, 81, {
            bold: true,
            align: "center",
        });

        line(10, 86, 200, 86);

        // --------------------------------------
        // MAIN SERVICE
        // --------------------------------------

        text("1", 15, 92);

        const serviceLines = doc.splitTextToSize(
            String(serviceName),
            112
        );

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(25, 25, 25);

        doc.text(serviceLines.slice(0, 2), 25, 92);

        text(formatCurrency(mainFee), 197, 92, {
            bold: true,
            align: "right",
            size: 9,
        });

        // --------------------------------------
        // TRAVEL DETAILS
        // Labels normal, values bold.
        // Each detail appears on a new line.
        // --------------------------------------

        const travelDetails = [
            ["Date of Journey: ", journeyDate],
            ["Travel Type: ", travelType],
            ["PNR: ", pnr],
            ["Departure City: ", departureCity],
            ["Arrival City: ", arrivalCity],
        ];

        const travelStartY = 98;
        const travelLineGap = 4;

        travelDetails.forEach(([label, value], index) => {
            const y = travelStartY + index * travelLineGap;

            const prefix = index === 0 ? "" : "";

            doc.setFont("helvetica", "normal");
            doc.setFontSize(6.5);
            doc.setTextColor(25, 25, 25);

            doc.text(`${prefix}${label}`, 25, y);

            const labelWidth = doc.getTextWidth(
                `${prefix}${label}`
            );

            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.5);

            const valueText = String(value || "-");

            doc.text(valueText, 25 + labelWidth, y);

            if (index === travelDetails.length - 1) {
                const valueWidth = doc.getTextWidth(valueText);

                doc.setFont("helvetica", "normal");
                doc.setFontSize(6.5);

                doc.text(
                    "",
                    25 + labelWidth + valueWidth + 0.5,
                    y
                );
            }
        });

        // --------------------------------------
        // CONVENIENCE FEES
        // --------------------------------------

        if (markup > 0) {
            text("2", 15, 120);

            text("Convenience Fees", 25, 120, {
                bold: true,
                size: 9,
            });

            text("-", 153, 120, {
                align: "center",
            });

            text(formatCurrency(markup), 197, 120, {
                bold: true,
                align: "right",
                size: 9,
            });
        }

        // --------------------------------------
        // GST
        // --------------------------------------

        if (markup > 0) {
            text("Output CGST @ 3%", 135, 130, {
                bold: true,
                align: "right",
            });

            text(formatCurrency(cgst), 197, 130, {
                bold: true,
                align: "right",
            });

            text("Output SGST @ 3%", 135, 136, {
                bold: true,
                align: "right",
            });

            text(formatCurrency(sgst), 197, 136, {
                bold: true,
                align: "right",
            });
        }

        // --------------------------------------
        // TOTAL
        // --------------------------------------

        line(165, 149, 200, 149);

        text("Total", 160, 153, {
            bold: true,
            align: "right",
        });

        text(`Rs. ${formatCurrency(grandTotal)}`, 197, 153, {
            bold: true,
            align: "right",
            size: 9,
        });

        // ======================================
        // AMOUNT IN WORDS
        // ======================================

        rect(10, 155, 190, 13);

        text("Amount Chargeable (in words)", 12, 159, {
            size: 7,
        });

        text(amountInWords(grandTotal), 12, 164, {
            bold: true,
            size: 8,
        });

        text("E. & O.E", 197, 159, {
            size: 7,
            align: "right",
        });

        // ======================================
        // TAX SUMMARY
        // ======================================

        rect(10, 168, 190, 24);

        text("Taxable Value", 85, 173, {
            bold: true,
            size: 7,
            align: "center",
        });

        text("CGST", 112, 173, {
            bold: true,
            size: 7,
            align: "center",
        });

        text("SGST/UTGST", 149, 173, {
            bold: true,
            size: 7,
            align: "center",
        });

        text("Total Tax", 184, 173, {
            bold: true,
            size: 7,
            align: "center",
        });

        text("Rate", 103, 178, {
            size: 7,
            align: "center",
        });

        text("Amount", 121, 178, {
            size: 7,
            align: "center",
        });

        text("Rate", 140, 178, {
            size: 7,
            align: "center",
        });

        text("Amount", 158, 178, {
            size: 7,
            align: "center",
        });

        text("Amount", 184, 178, {
            size: 7,
            align: "center",
        });

        line(10, 180, 200, 180);

        text(formatCurrency(markup), 85, 185, {
            size: 7,
            align: "right",
        });

        text("3%", 103, 185, {
            size: 7,
            align: "center",
        });

        text(formatCurrency(cgst), 121, 185, {
            size: 7,
            align: "center",
        });

        text("3%", 140, 185, {
            size: 7,
            align: "center",
        });

        text(formatCurrency(sgst), 158, 185, {
            size: 7,
            align: "center",
        });

        text(formatCurrency(gstAmount), 194, 185, {
            size: 7,
            align: "right",
        });

        line(10, 188, 200, 188);

        text("Total Tax Amount", 75, 191, {
            bold: true,
            size: 7,
        });

        text(formatCurrency(gstAmount), 194, 191, {
            bold: true,
            size: 7,
            align: "right",
        });

        // ======================================
        // TAX AMOUNT IN WORDS
        // ======================================

        text(
            `Tax Amount (in words): INR ${numberToWords(
                Math.round(gstAmount)
            )} `,
            12,
            197,
            {
                bold: true,
                size: 7,
            }
        );

        // ======================================
        // BANK DETAILS
        // Labels normal, values bold.
        // Branch and IFSC on separate lines.
        // ======================================

        rect(10, 201, 190, 29);

        text("Company's Bank Details", 115, 206, {
            bold: true,
            size: 8,
        });

        labelValue(
            "Bank Name: ",
            COMPANY.bankName,
            115,
            212,
            8
        );

        labelValue(
            "A/c No.: ",
            COMPANY.accountNo,
            115,
            217,
            8
        );

        labelValue(
            "Branch: ",
            COMPANY.branch,
            115,
            222,
            8
        );

        labelValue(
            "IFSC Code: ",
            COMPANY.ifsc,
            115,
            227,
            8
        );

        // ======================================
        // DECLARATION
        // ======================================

        rect(10, 230, 190, 23);

        line(110, 230, 110, 253);

        text("Declaration", 12, 235, {
            bold: true,
            size: 7,
        });

        const declaration =
            "We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.";

        const declarationLines = doc.splitTextToSize(
            declaration,
            94
        );

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(25, 25, 25);

        doc.text(declarationLines, 12, 240);

        text(`for ${COMPANY.name}`, 197, 235, {
            bold: true,
            align: "right",
            size: 8,
        });

        text("Authorised Signatory", 197, 250, {
            align: "right",
            size: 7,
        });

        // ======================================
        // FOOTER
        // ======================================

        text(
            "This is a Computer Generated Invoice",
            105,
            258,
            {
                size: 8,
                align: "center",
            }
        );

        // ======================================
        // DOWNLOAD PDF
        // ======================================

        const safeInvoiceNo = String(invoiceNo).replace(
            /[^a-zA-Z0-9-_]/g,
            "_"
        );

        doc.save(`Invoice_${safeInvoiceNo}.pdf`);

    } catch (error) {
        console.error("Invoice PDF generation error:", error);
        throw error;
    }
};

export default drawInvoicePDF;
