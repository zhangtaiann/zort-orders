// Shared frontend utilities
function formatCurrency(amount) {
    return new Intl.NumberFormat('th-TH', {
        style: 'currency',
        currency: 'THB'
    }).format(amount);
}

function showError(message) {
    const content = document.getElementById('content');
    content.innerHTML = `
        <div class="alert alert-destructive">
            <strong>⚠️ เกิดข้อผิดพลาด</strong><br>
            ${message}
        </div>
    `;
}
