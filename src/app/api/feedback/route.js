import nodemailer from "nodemailer";

// Simple in-memory store for rate limiting
const rateLimitStore = new Map();

// Rate limiting function
function checkRateLimit(ip) {
  const now = Date.now();
  const oneHour = 60 * 60 * 1000; // 1 hour in milliseconds
  const maxRequests = 5; // Maximum 5 requests per hour

  if (!rateLimitStore.has(ip)) {
    rateLimitStore.set(ip, { count: 1, resetTime: now + oneHour });
    return true;
  }

  const record = rateLimitStore.get(ip);
  
  // Reset if an hour has passed
  if (now > record.resetTime) {
    rateLimitStore.set(ip, { count: 1, resetTime: now + oneHour });
    return true;
  }

  // Check if limit exceeded
  if (record.count >= maxRequests) {
    return false;
  }

  // Increment count
  record.count++;
  return true;
}

// Clean up old records periodically
setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of rateLimitStore.entries()) {
    if (now > record.resetTime) {
      rateLimitStore.delete(ip);
    }
  }
}, 60 * 60 * 1000); // Clean up every hour

// Validation function
function validateInput(email, content) {
  if (!email || !content) {
    return { valid: false, message: "Email và nội dung không được để trống" };
  }

  if (typeof email !== 'string' || typeof content !== 'string') {
    return { valid: false, message: "Dữ liệu không hợp lệ" };
  }

  // Email validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, message: "Email không hợp lệ" };
  }

  // Content length validation
  if (content.trim().length < 5) {
    return { valid: false, message: "Nội dung phải có ít nhất 5 ký tự" };
  }

  if (content.length > 1000) {
    return { valid: false, message: "Nội dung không được vượt quá 1000 ký tự" };
  }

  return { valid: true };
}

export async function POST(req) {
  try {
    // Check if environment variables are set
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS || !process.env.EMAIL_TO) {
      console.error('Missing email configuration');
      return new Response(JSON.stringify({ 
        message: "Cấu hình email chưa hoàn tất. Vui lòng liên hệ admin." 
      }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      });
    }

    // Get client IP
    const forwarded = req.headers.get("x-forwarded-for");
    const ip = forwarded ? forwarded.split(",")[0] : req.headers.get("x-real-ip") || "unknown";

    // Check rate limit
    if (!checkRateLimit(ip)) {
      return new Response(JSON.stringify({ 
        message: "Bạn đã gửi quá nhiều góp ý. Vui lòng thử lại sau 1 giờ." 
      }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
        },
      });
    }

    // Parse request body
    let body;
    try {
      body = await req.json();
    } catch (error) {
      return new Response(JSON.stringify({ 
        message: "Dữ liệu gửi không hợp lệ" 
      }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
        },
      });
    }

    const { email, content } = body;

    // Validate input
    const validation = validateInput(email, content);
    if (!validation.valid) {
      return new Response(JSON.stringify({ 
        message: validation.message 
      }), {
        status: 400,
        headers: {
          'Content-Type': 'application/json',
        },
      });
    }

    // Set up the Nodemailer transporter
    const transporter = nodemailer.createTransport({
      service: "Gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    // Sanitize content for HTML
    const sanitizedContent = content
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');

    // Send the email
    const info = await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: process.env.EMAIL_TO,
      subject: `Góp ý phản hồi từ ${email}`,
      text: content,
      html: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
               <h2 style="color: #80b500;">Góp ý phản hồi mới</h2>
               <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
                 <p><strong>Email:</strong> ${email}</p>
                 <p><strong>IP:</strong> ${ip}</p>
                 <p><strong>Thời gian:</strong> ${new Date().toLocaleString('vi-VN')}</p>
                 <p><strong>Nội dung:</strong></p>
                 <div style="background-color: white; padding: 15px; border-radius: 5px; margin-top: 10px;">
                   ${sanitizedContent}
                 </div>
               </div>
               <p style="color: #666; font-size: 12px;">Email này được gửi từ form góp ý phản hồi trên website Agrotop.</p>
             </div>`,
    });

    console.log('Email sent successfully:', info.messageId);

    return new Response(JSON.stringify({ message: "Gửi góp ý thành công!" }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
      },
    });

  } catch (error) {
    console.error('Error in feedback API:', error);
    
    // Handle specific nodemailer errors
    if (error.code === 'EAUTH') {
      return new Response(JSON.stringify({ 
        message: "Lỗi xác thực email. Vui lòng liên hệ admin." 
      }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      });
    }

    if (error.code === 'ECONNECTION') {
      return new Response(JSON.stringify({ 
        message: "Không thể kết nối đến máy chủ email. Vui lòng thử lại sau." 
      }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
        },
      });
    }

    return new Response(JSON.stringify({ 
      message: "Không thể gửi góp ý. Vui lòng thử lại sau." 
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }
} 