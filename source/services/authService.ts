// Version simplifiée pour le développement (côté client)
// En production, ces fonctions devraient appeler une API backend

// Types pour l'authentification
export interface User {
  id: string;
  email: string;
  phone: string;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
  preferred_language: string;
  profile_picture?: string;
  email_verified_at?: Date;
  phone_verified_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  email: string;
  phone: string;
  password: string;
  first_name: string;
  last_name: string;
}

// Génération des tokens (simplifiée pour le développement)
export function generateTokens(userId: string): AuthTokens {
  // Simulation de tokens pour le développement
  const accessToken = btoa(`${userId}-${Date.now()}`);
  const refreshToken = btoa(`${userId}-${Date.now()}-refresh`);
  const expiresIn = 7 * 24 * 60 * 60; // 7 jours en secondes

  return {
    accessToken,
    refreshToken,
    expiresIn
  };
}

// Création d'un utilisateur simulé
function createMockUser(credentials: RegisterCredentials): User {
  return {
    id: crypto.randomUUID(),
    email: credentials.email,
    phone: credentials.phone,
    first_name: credentials.first_name,
    last_name: credentials.last_name,
    role: 'TOURIST',
    is_active: true,
    preferred_language: 'FR',
    created_at: new Date(),
    updated_at: new Date()
  };
}

// Inscription d'un utilisateur (version développement)
export async function registerUser(credentials: RegisterCredentials): Promise<{ user: User; tokens: AuthTokens; error: Error | null }> {
  try {
    // Simulation d'un délai réseau
    await new Promise(resolve => setTimeout(resolve, 500));

    // Vérifier si l'email existe déjà (en localStorage)
    const existingUsers = JSON.parse(localStorage.getItem('mockUsers') || '[]');
    const existingEmail = existingUsers.find((u: any) => u.email === credentials.email);

    if (existingEmail) {
      return {
        user: {} as User,
        tokens: {} as AuthTokens,
        error: new Error('Un compte avec cet email existe déjà')
      };
    }

    // Créer l'utilisateur
    const newUser = createMockUser(credentials);
    
    // Générer les tokens
    const tokens = generateTokens(newUser.id);

    // Sauvegarder dans localStorage
    existingUsers.push(newUser);
    localStorage.setItem('mockUsers', JSON.stringify(existingUsers));

    return {
      user: newUser,
      tokens,
      error: null
    };
  } catch (error) {
    console.error('Registration error:', error);
    return {
      user: {} as User,
      tokens: {} as AuthTokens,
      error: error instanceof Error ? error : new Error('Erreur lors de l\'inscription')
    };
  }
}

// Connexion d'un utilisateur (version développement)
export async function loginUser(credentials: LoginCredentials): Promise<{ user: User; tokens: AuthTokens; error: Error | null }> {
  try {
    // Simulation d'un délai réseau
    await new Promise(resolve => setTimeout(resolve, 500));

    // Récupérer les utilisateurs depuis localStorage
    const existingUsers = JSON.parse(localStorage.getItem('mockUsers') || '[]');
    const user = existingUsers.find((u: any) => u.email === credentials.email);

    if (!user) {
      // Créer un utilisateur de test pour la démo
      const testUser: User = {
        id: crypto.randomUUID(),
        email: credentials.email,
        phone: '+237600000000',
        first_name: 'Test',
        last_name: 'User',
        role: 'TOURIST',
        is_active: true,
        preferred_language: 'FR',
        created_at: new Date(),
        updated_at: new Date()
      };

      existingUsers.push(testUser);
      localStorage.setItem('mockUsers', JSON.stringify(existingUsers));

      const tokens = generateTokens(testUser.id);
      return {
        user: testUser,
        tokens,
        error: null
      };
    }

    // Générer les tokens
    const tokens = generateTokens(user.id);

    return {
      user,
      tokens,
      error: null
    };
  } catch (error) {
    console.error('Login error:', error);
    return {
      user: {} as User,
      tokens: {} as AuthTokens,
      error: error instanceof Error ? error : new Error('Erreur lors de la connexion')
    };
  }
}

// Rafraîchir le token d'accès (version développement)
export async function refreshAccessToken(refreshToken: string): Promise<{ tokens: AuthTokens | null; error: Error | null }> {
  try {
    // Simulation d'un délai réseau
    await new Promise(resolve => setTimeout(resolve, 300));

    // Extraire l'userId du token
    const userId = refreshToken.split('-')[0];

    if (!userId) {
      return {
        tokens: null,
        error: new Error('Token de rafraîchissement invalide')
      };
    }

    // Générer de nouveaux tokens
    const tokens = generateTokens(userId);

    return {
      tokens,
      error: null
    };
  } catch (error) {
    console.error('Refresh token error:', error);
    return {
      tokens: null,
      error: error instanceof Error ? error : new Error('Erreur lors du rafraîchissement du token')
    };
  }
}

// Déconnexion d'un utilisateur (version développement)
export async function logoutUser(refreshToken: string): Promise<{ error: Error | null }> {
  try {
    // Simulation d'un délai réseau
    await new Promise(resolve => setTimeout(resolve, 300));

    // En production, supprimer le refresh token de la base de données
    // Pour le développement, on ne fait rien
    return { error: null };
  } catch (error) {
    console.error('Logout error:', error);
    return {
      error: error instanceof Error ? error : new Error('Erreur lors de la déconnexion')
    };
  }
}

// Récupérer un utilisateur par ID (version développement)
export async function getUserById(userId: string): Promise<{ user: User | null; error: Error | null }> {
  try {
    // Récupérer les utilisateurs depuis localStorage
    const existingUsers = JSON.parse(localStorage.getItem('mockUsers') || '[]');
    const user = existingUsers.find((u: any) => u.id === userId);

    return {
      user: user || null,
      error: null
    };
  } catch (error) {
    console.error('Get user error:', error);
    return {
      user: null,
      error: error instanceof Error ? error : new Error('Erreur lors de la récupération de l\'utilisateur')
    };
  }
}

// Mettre à jour le profil d'un utilisateur (version développement)
export async function updateUserProfile(
  userId: string,
  updates: {
    first_name?: string;
    last_name?: string;
    phone?: string;
    profile_picture?: string;
    preferred_language?: string;
  }
): Promise<{ user: User | null; error: Error | null }> {
  try {
    // Récupérer les utilisateurs depuis localStorage
    const existingUsers = JSON.parse(localStorage.getItem('mockUsers') || '[]');
    const userIndex = existingUsers.findIndex((u: any) => u.id === userId);

    if (userIndex === -1) {
      return {
        user: null,
        error: new Error('Utilisateur non trouvé')
      };
    }

    // Mettre à jour l'utilisateur
    existingUsers[userIndex] = {
      ...existingUsers[userIndex],
      ...updates,
      updated_at: new Date()
    };

    localStorage.setItem('mockUsers', JSON.stringify(existingUsers));

    return {
      user: existingUsers[userIndex],
      error: null
    };
  } catch (error) {
    console.error('Update user error:', error);
    return {
      user: null,
      error: error instanceof Error ? error : new Error('Erreur lors de la mise à jour du profil')
    };
  }
}