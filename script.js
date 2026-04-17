// Global variables
let userData = null;
let balance = 500;

// Check if on signup page
if (document.getElementById('signupForm')) {
    document.getElementById('signupForm').addEventListener('submit', handleSignup);
}

// Check if on login page
if (document.getElementById('loginForm')) {
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
}

// Check if on dashboard page
if (document.getElementById('balance')) {
    loadUserData();
    setupDashboardEventListeners();
}

// Check if on withdraw page
if (document.getElementById('withdrawForm')) {
    loadUserData();
    document.getElementById('withdrawForm').addEventListener('submit', handleWithdraw);
    document.getElementById('logoutBtn')?.addEventListener('click', handleLogout);
}

// Signup handler
async function handleSignup(e) {
    e.preventDefault();
    
    const name = document.getElementById('name').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const referralCode = document.getElementById('referralCode').value;
    
    if (password !== confirmPassword) {
        alert('Passwords do not match!');
        return;
    }
    
    try {
        const response = await fetch('/api/signup', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ name, email, password, confirmPassword, referralCode })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Signup successful! Redirecting to dashboard...');
            window.location.href = '/dashboard';
        } else {
            alert(data.message);
        }
    } catch (error) {
        alert('Error signing up. Please try again.');
    }
}

// Login handler
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert('Login successful! Redirecting to dashboard...');
            window.location.href = '/dashboard';
        } else {
            alert(data.message);
        }
    } catch (error) {
        alert('Error logging in. Please try again.');
    }
}

// Load user data
async function loadUserData() {
    try {
        const response = await fetch('/api/user');
        const data = await response.json();
        
        if (data.success) {
            userData = data.user;
            balance = data.user.balance;
            
            // Update balance display
            const balanceElement = document.getElementById('balance');
            if (balanceElement) {
                balanceElement.textContent = balance;
            }
            
            // Update user name
            const userNameElement = document.getElementById('userName');
            if (userNameElement) {
                userNameElement.textContent = `Welcome, ${userData.name}!`;
            }
            
            // Check spin cooldown
            checkSpinCooldown();
        } else {
            window.location.href = '/login';
        }
    } catch (error) {
        console.error('Error loading user data:', error);
    }
}

// Check spin cooldown
function checkSpinCooldown() {
    if (!userData.lastSpin) return;
    
    const now = new Date();
    const lastSpin = new Date(userData.lastSpin);
    const hoursPassed = (now - lastSpin) / (1000 * 60 * 60);
    
    const spinBtn = document.getElementById('spinBtn');
    const cooldownText = document.getElementById('spinCooldown');
    
    if (hoursPassed < 24) {
        const hoursLeft = Math.ceil(24 - hoursPassed);
        if (spinBtn) {
            spinBtn.disabled = true;
            spinBtn.textContent = 'Wait to Spin';
        }
        if (cooldownText) {
            cooldownText.textContent = `Available in ${hoursLeft} hours`;
        }
    } else {
        if (spinBtn) {
            spinBtn.disabled = false;
            spinBtn.textContent = 'Spin Now';
        }
        if (cooldownText) {
            cooldownText.textContent = '';
        }
    }
}

// Setup dashboard event listeners
function setupDashboardEventListeners() {
    // Logout button
    document.getElementById('logoutBtn')?.addEventListener('click', handleLogout);
    
    // Spin wheel button
    document.getElementById('spinBtn')?.addEventListener('click', openSpinModal);
    
    // Watch ad button
    document.getElementById('watchAdBtn')?.addEventListener('click', handleWatchAd);
    
    // Refer button
    document.getElementById('referBtn')?.addEventListener('click', openReferModal);
    
    // Withdraw button
    document.getElementById('withdrawBtn')?.addEventListener('click', () => {
        window.location.href = '/withdraw';
    });
    
    // Modal close buttons
    document.querySelectorAll('.close').forEach(btn => {
        btn.addEventListener('click', closeAllModals);
    });
    
    // Spin wheel button in modal
    document.getElementById('spinWheelBtn')?.addEventListener('click', spinWheel);
    
    // Copy referral code button
    document.getElementById('copyReferralBtn')?.addEventListener('click', copyReferralCode);
    
    // Close modals on outside click
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            closeAllModals();
        }
    });
}

// Logout handler
async function handleLogout() {
    try {
        await fetch('/api/logout', { method: 'POST' });
        window.location.href = '/login';
    } catch (error) {
        console.error('Error logging out:', error);
    }
}

// Open spin modal
function openSpinModal() {
    const modal = document.getElementById('spinModal');
    if (modal) {
        modal.classList.add('active');
        drawWheel();
    }
}

// Close all modals
function closeAllModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.classList.remove('active');
    });
}

// Draw spin wheel
function drawWheel() {
    const canvas = document.getElementById('wheelCanvas');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = canvas.width / 2 - 10;
    
    const segments = [
        { label: '₹30', color: '#FF6B6B' },
        { label: '₹10', color: '#4ECDC4' },
        { label: '₹5', color: '#45B7D1' },
        { label: '₹50', color: '#96CEB4' },
        { label: '₹0', color: '#FFEAA7' }
    ];
    
    const segmentAngle = (2 * Math.PI) / segments.length;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    segments.forEach((segment, index) => {
        const startAngle = index * segmentAngle;
        const endAngle = startAngle + segmentAngle;
        
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.closePath();
        ctx.fillStyle = segment.color;
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Draw label
        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(startAngle + segmentAngle / 2);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 18px Arial';
        ctx.fillText(segment.label, radius - 40, 5);
        ctx.restore();
    });
    
    // Draw center circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, 30, 0, 2 * Math.PI);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // Draw pointer
    ctx.beginPath();
    ctx.moveTo(centerX + radius + 10, centerY);
    ctx.lineTo(centerX + radius - 20, centerY - 15);
    ctx.lineTo(centerX + radius - 20, centerY + 15);
    ctx.closePath();
    ctx.fillStyle = '#333';
    ctx.fill();
}

// Spin wheel
async function spinWheel() {
    const spinBtn = document.getElementById('spinWheelBtn');
    const resultText = document.getElementById('spinResult');
    
    spinBtn.disabled = true;
    resultText.textContent = 'Spinning...';
    
    try {
        const response = await fetch('/api/spin', {
            method: 'POST'
        });
        
        const data = await response.json();
        
        if (data.success) {
            // Animate wheel
            await animateWheel(data.reward);
            
            resultText.textContent = `You won ₹${data.reward}!`;
            balance = data.newBalance;
            document.getElementById('balance').textContent = balance;
            
            if (data.reward > 0) {
                triggerConfetti();
            }
            
            setTimeout(() => {
                closeAllModals();
                loadUserData();
            }, 2000);
        } else {
            resultText.textContent = data.message;
            setTimeout(() => {
                closeAllModals();
            }, 2000);
        }
    } catch (error) {
        resultText.textContent = 'Error spinning wheel';
        spinBtn.disabled = false;
    }
}

// Animate wheel
function animateWheel(reward) {
    return new Promise((resolve) => {
        const canvas = document.getElementById('wheelCanvas');
        const ctx = canvas.getContext('2d');
        let rotation = 0;
        const totalRotation = 360 * 5 + Math.random() * 360;
        const duration = 3000;
        const startTime = Date.now();
        
        function animate() {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easeOut = 1 - Math.pow(1 - progress, 3);
            
            rotation = totalRotation * easeOut;
            
            ctx.save();
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate((rotation * Math.PI) / 180);
            ctx.translate(-canvas.width / 2, -canvas.height / 2);
            drawWheel();
            ctx.restore();
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                resolve();
            }
        }
        
        animate();
    });
}

// Handle watch ad
async function handleWatchAd() {
    const modal = document.getElementById('adModal');
    if (modal) {
        modal.classList.add('active');
    }
    
    // Simulate ad watching
    setTimeout(async () => {
        try {
            const response = await fetch('/api/watch-ad', {
                method: 'POST'
            });
            
            const data = await response.json();
            
            if (data.success) {
                alert(`You earned ₹${data.reward}!`);
                balance = data.newBalance;
                document.getElementById('balance').textContent = balance;
                triggerConfetti();
                loadUserData();
            }
        } catch (error) {
            alert('Error watching ad');
        }
        
        closeAllModals();
    }, 3000);
}

// Open refer modal
function openReferModal() {
    const modal = document.getElementById('referModal');
    if (modal) {
        modal.classList.add('active');
        document.getElementById('referralCodeDisplay').textContent = userData.referralCode;
    }
}

// Copy referral code
function copyReferralCode() {
    const code = userData.referralCode;
    navigator.clipboard.writeText(code).then(() => {
        alert('Referral code copied!');
    }).catch(() => {
        alert('Failed to copy code');
    });
}

// Generate share link
function generateShareLink() {
    const shareLink = `${window.location.origin}/invite/${userData.referralCode}`;
    const shareLinkDiv = document.getElementById('shareLink');
    if (shareLinkDiv) {
        shareLinkDiv.textContent = shareLink;
    }
    
    navigator.clipboard.writeText(shareLink).then(() => {
        alert('Share link copied! Send it to your friends to prank them!');
    }).catch(() => {
        alert('Failed to copy link');
    });
}

// Handle withdraw
function handleWithdraw(e) {
    e.preventDefault();
    
    const loadingModal = document.getElementById('loadingModal');
    if (loadingModal) {
        loadingModal.classList.add('active');
    }
    
    // Simulate processing
    setTimeout(() => {
        closeAllModals();
        
        const prankModal = document.getElementById('prankModal');
        if (prankModal) {
            prankModal.classList.add('active');
        }
        
        // Setup prank modal buttons
        document.getElementById('prankShareBtn')?.addEventListener('click', () => {
            window.location.href = '/dashboard';
            generateShareLink();
        });
        
        document.getElementById('prankCloseBtn')?.addEventListener('click', () => {
            closeAllModals();
            window.location.href = '/dashboard';
        });
    }, 3000);
}

// Confetti animation
function triggerConfetti() {
    const canvas = document.getElementById('confettiCanvas');
    if (!canvas) return;
    
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    
    const ctx = canvas.getContext('2d');
    const confetti = [];
    const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD', '#98D8C8'];
    
    for (let i = 0; i < 150; i++) {
        confetti.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height - canvas.height,
            size: Math.random() * 10 + 5,
            color: colors[Math.floor(Math.random() * colors.length)],
            speedY: Math.random() * 3 + 2,
            speedX: Math.random() * 2 - 1,
            rotation: Math.random() * 360,
            rotationSpeed: Math.random() * 10 - 5
        });
    }
    
    let animationId;
    
    function animateConfetti() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        confetti.forEach((particle, index) => {
            particle.y += particle.speedY;
            particle.x += particle.speedX;
            particle.rotation += particle.rotationSpeed;
            
            ctx.save();
            ctx.translate(particle.x, particle.y);
            ctx.rotate((particle.rotation * Math.PI) / 180);
            ctx.fillStyle = particle.color;
            ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size);
            ctx.restore();
            
            if (particle.y > canvas.height) {
                confetti.splice(index, 1);
            }
        });
        
        if (confetti.length > 0) {
            animationId = requestAnimationFrame(animateConfetti);
        }
    }
    
    animateConfetti();
    
    setTimeout(() => {
        cancelAnimationFrame(animationId);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }, 5000);
}

// Handle window resize for confetti
window.addEventListener('resize', () => {
    const canvas = document.getElementById('confettiCanvas');
    if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
});
