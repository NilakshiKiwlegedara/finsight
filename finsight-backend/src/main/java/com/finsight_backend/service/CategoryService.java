package com.finsight_backend.service;

import com.finsight_backend.entity.Category;
import com.finsight_backend.dto.CategoryRequest;
import com.finsight_backend.repository.CategoryRepository;
import com.finsight_backend.repository.TransactionRepository;
import com.finsight_backend.repository.BudgetRepository;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final CurrentUserService currentUserService;
    private final TransactionRepository transactions;
    private final BudgetRepository budgets;

    public CategoryService(CategoryRepository categoryRepository, CurrentUserService currentUserService,
                           TransactionRepository transactions, BudgetRepository budgets) {
        this.categoryRepository = categoryRepository;
        this.currentUserService = currentUserService;
        this.transactions = transactions;
        this.budgets = budgets;
    }

    public Category createCategory(CategoryRequest category) {
        Category created = new Category();
        created.setName(category.name().trim());
        created.setType(category.type());
        created.setDefault(false);
        created.setUser(currentUserService.getCurrentUser());
        return categoryRepository.save(created);
    }

    @Transactional(readOnly = true)
    public List<Category> getAllCategories(boolean includeArchived) {
        Long userId = currentUserService.getCurrentUser().getId();
        return includeArchived ? categoryRepository.findAllByUserId(userId)
                : categoryRepository.findAllByUserIdAndArchivedFalse(userId);
    }

    public Category updateCategory(Long id, CategoryRequest request) {
        Category category = ownedForUpdate(id);
        requireCustom(category);
        if (category.isArchived()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Archived categories cannot be edited");
        }
        if (category.getType() != request.type()
                && (transactions.existsByCategoryId(id) || budgets.existsByCategoryId(id))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Category type cannot change while transactions or budgets use it");
        }
        category.setName(request.name().trim());
        category.setType(request.type());
        return categoryRepository.save(category);
    }

    public Category archiveCategory(Long id) {
        Category category = ownedForUpdate(id);
        requireCustom(category);
        category.setArchived(true);
        return categoryRepository.save(category);
    }

    public Category getCategoryForWrite(Long id, Long existingCategoryId) {
        Category category = ownedForUpdate(id);
        if (category.isArchived() && !category.getId().equals(existingCategoryId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Archived categories cannot be selected for new transactions or budgets");
        }
        return category;
    }

    private Category ownedForUpdate(Long id) {
        if (id == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category id is required");
        // Serialize archive/type edits with financial writes to this category.
        return categoryRepository.findOwnedForUpdate(id, currentUserService.getCurrentUser().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
    }

    private void requireCustom(Category category) {
        if (category.isDefault()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Default categories are protected");
        }
    }

    @Transactional(readOnly = true)
    public Category getCategoryById(Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category id is required");
        }
        return categoryRepository.findByIdAndUserId(id, currentUserService.getCurrentUser().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
    }
}
