import { NextResponse } from 'next/server';

export async function GET(request, { params }) {
  const { id } = params;

  try {
    // Get the book details from Google Books API
    const bookResponse = await fetch(
      `https://www.googleapis.com/books/v1/volumes/${id}?key=${process.env.NEXT_PUBLIC_GOOGLE_BOOKS_API_KEY}`
    );

    if (!bookResponse.ok) {
      // If API fails, try to create a direct Google Books URL
      const directUrl = `https://books.google.com.ph/books?id=x8BvqSRbR3cC&lpg=PA113&dq=Java&pg=PP1&output=embed`;

      const fallbackHtml = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <title>Book Preview</title>
          <style>
            body { margin: 0; padding: 20px; font-family: Arial, sans-serif; background: #f5f5f5; }
            .container { max-width: 800px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
            .header { padding: 20px; border-bottom: 1px solid #eee; text-align: center; }
            .content { padding: 20px; }
            .fallback { text-align: center; padding: 40px; }
            .fallback a { display: inline-block; padding: 12px 24px; background: #4285f4; color: white; text-decoration: none; border-radius: 4px; margin: 10px; }
            .fallback a:hover { background: #3367d6; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Book Preview</h1>
              <p>Loading book content...</p>
            </div>
            <div class="content">
              <div class="fallback">
                <p>Click below to open the book preview:</p>
                <a href="${directUrl}" target="_blank">📖 Open Book in Google Books</a>
                <p style="margin-top: 20px; font-size: 14px; color: #666;">
                  If the book doesn't load, it may not have a preview available.
                </p>
              </div>
            </div>
          </div>
          <script>
            // Auto-redirect after a short delay
            setTimeout(() => {
              window.location.href = '${directUrl}';
            }, 2000);
          </script>
        </body>
        </html>
      `;

      return new NextResponse(fallbackHtml, {
        status: 200,
        headers: {
          'Content-Type': 'text/html',
        },
      });
    }

    const bookData = await bookResponse.json();
    const volumeInfo = bookData.volumeInfo;

    // Check if preview is available
    const previewLink = volumeInfo.previewLink || `https://books.google.com/books?id=${id}&printsec=frontcover&source=gbs_ge_summary_r&cad=0#v=onepage&q&f=false`;
    const embeddable = volumeInfo.embeddable;

    // Create an embed page that handles the preview properly
    const embedHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>${volumeInfo.title || 'Book Preview'} - Book Preview</title>
        <style>
          body { margin: 0; padding: 0; font-family: Arial, sans-serif; background: #f5f5f5; }
          .container { width: 100%; height: 100vh; position: relative; }
          .header { padding: 10px 20px; background: white; border-bottom: 1px solid #eee; display: flex; justify-content: space-between; align-items: center; }
          .content { width: 100%; height: calc(100vh - 60px); }
          .preview-frame { width: 100%; height: 100%; border: none; }
          .fallback { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; padding: 40px; background: white; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          .fallback a { display: inline-block; padding: 12px 24px; background: #4285f4; color: white; text-decoration: none; border-radius: 4px; margin: 10px; }
          .fallback a:hover { background: #3367d6; }
          .loading { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; }
          .spinner { border: 4px solid #f3f3f3; border-top: 4px solid #4285f4; border-radius: 50%; width: 40px; height: 40px; animation: spin 1s linear infinite; margin: 0 auto 20px; }
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div>
              <h2 style="margin: 0; font-size: 18px;">${volumeInfo.title || 'Book Preview'}</h2>
              <p style="margin: 5px 0; font-size: 14px; color: #666;">${volumeInfo.authors?.join(', ') || 'Unknown Author'}</p>
            </div>
            <div>
              <a href="${previewLink}" target="_blank" style="padding: 8px 16px; background: #4285f4; color: white; text-decoration: none; border-radius: 4px; font-size: 14px;">Open in New Tab</a>
            </div>
          </div>
          <div class="content">
            <div class="loading" id="loading">
              <div class="spinner"></div>
              <p>Loading book preview...</p>
            </div>
            <iframe
              src="${previewLink}"
              class="preview-frame"
              id="bookFrame"
              title="Book Preview"
              onload="document.getElementById('loading').style.display='none';"
              onerror="showFallback()"
            ></iframe>
          </div>
        </div>

        <div class="fallback" id="fallback" style="display: none;">
          <h3>Preview Unavailable</h3>
          <p>This book preview couldn't be loaded in the reader.</p>
          <a href="${previewLink}" target="_blank">📖 Open in Google Books</a>
          ${volumeInfo.infoLink ? `<a href="${volumeInfo.infoLink}" target="_blank">📚 View Details</a>` : ''}
        </div>

        <script>
          function showFallback() {
            document.getElementById('loading').style.display = 'none';
            document.getElementById('bookFrame').style.display = 'none';
            document.getElementById('fallback').style.display = 'block';
          }

          // Timeout fallback
          setTimeout(() => {
            const frame = document.getElementById('bookFrame');
            if (frame && frame.contentDocument && frame.contentDocument.body && frame.contentDocument.body.innerHTML.trim() === '') {
              showFallback();
            }
          }, 10000);
        </script>
      </body>
      </html>
    `;

    return new NextResponse(embedHtml, {
      status: 200,
      headers: {
        'Content-Type': 'text/html',
        'X-Frame-Options': 'SAMEORIGIN',
      },
    });

  } catch (error) {
    console.error('Error in book API route:', error);

    // Ultimate fallback - redirect to Google Books
    const directUrl = `https://books.google.com/books?id=${id}&printsec=frontcover&source=gbs_ge_summary_r&cad=0#v=onepage&q&f=false`;
    return NextResponse.redirect(directUrl);
  }
}