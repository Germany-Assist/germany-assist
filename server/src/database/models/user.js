import { DataTypes, Model } from "sequelize";
import { sequelize } from "../../configs/database.js";

class User extends Model {}

User.init(
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    googleId: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
    },

    firstName: {
      type: DataTypes.STRING(50),
      allowNull: true, // <-- changed
      validate: {
        len: {
          args: [1, 50],
          msg: "First name must be 50 characters or fewer",
        },
        is: {
          args: /^[\p{L}\p{M}\u0640'’ʼ.\-\s]+$/u,
          msg: "First name can only contain letters, spaces, hyphens, apostrophes and periods",
        },
      },
    },

    lastName: {
      type: DataTypes.STRING(50),
      allowNull: true, // <-- changed
      validate: {
        len: {
          args: [1, 50],
          msg: "Last name must be 50 characters or fewer",
        },
      },
    },

    fullName: {
      type: DataTypes.VIRTUAL,
      get() {
        if (this.firstName && this.lastName)
          return this.firstName + " " + this.lastName;

        return this.firstName || this.lastName || null;
      },
    },

    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: { msg: "Email already in use" },
      validate: {
        isEmail: { msg: "Invalid email format" },
      },
    },

    password: {
      type: DataTypes.STRING(60),
      allowNull: true, // <-- changed for Google users
      validate: {
        isStrong(value) {
          if (!value) return; // allow null for google users
          if (!/[A-Z]/.test(value))
            throw new Error(
              "Password must contain at least one uppercase letter"
            );
          if (!/[a-z]/.test(value))
            throw new Error(
              "Password must contain at least one lowercase letter"
            );
          if (!/[0-9]/.test(value))
            throw new Error("Password must contain at least one number");
          if (!/[^a-zA-Z0-9]/.test(value))
            throw new Error(
              "Password must contain at least one special character"
            );
        },
      },
    },

    dob: {
      type: DataTypes.DATE,
      allowNull: true,
    },

    isVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },

    // Set while an account-deletion request is inside its grace period (or
    // blocked awaiting resolution). The user can still sign in to cancel.
    isDeactivated: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },

    // Incremented on password change, password reset and logout to revoke
    // outstanding refresh tokens. Existing tokens without a `tv` claim map to
    // version 0 so deploying this column does not log every session out.
    tokenVersion: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },

    isRoot: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    // Identity verification is separate from email verification (isVerified).
    identityVerified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    identityVerifiedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    onboardingCompletedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    // First-touch referral attribution (ADR 0014 D2): set once at client
    // signup from the ga_ref cookie, never overwritten afterwards. Points to
    // affiliate_profiles.id.
    referredByAffiliateId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    // Signup legal acceptance evidence. Versions record which Terms/Privacy
    // text was accepted; timestamps record when the user attested and agreed.
    // Kept separate from analytics/marketing consent.
    termsAcceptedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    termsVersion: {
      type: DataTypes.STRING(32),
      allowNull: true,
    },
    privacyAcceptedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    privacyVersion: {
      type: DataTypes.STRING(32),
      allowNull: true,
    },
    ageConfirmedAt: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    paranoid: true,
    modelName: "User",
  }
);

export default User;
