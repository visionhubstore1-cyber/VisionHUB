export const validateRegisterName = (name) => {
    const trimmedName = name.trim();

    if (!trimmedName) {
        return 'Name is required';
    }

    if (trimmedName.length < 2 || trimmedName.length > 80) {
        return 'Name must be between 2 and 80 characters';
    }

    if (!/^[A-Za-z ]+$/.test(trimmedName)) {
        return 'Name can contain only letters and spaces';
    }

    return '';
};
