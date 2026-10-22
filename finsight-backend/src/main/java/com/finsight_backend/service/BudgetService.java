package com.finsight_backend.service;

import com.finsight_backend.entity.Budget;
import com.finsight_backend.entity.Category;
import com.finsight_backend.enums.TransactionType;
import com.finsight_backend.dto.BudgetRequest;
import com.finsight_backend.repository.BudgetRepository;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final CurrentUserService currentUserService;
    private final CategoryService categoryService;

    public BudgetService(BudgetRepository budgetRepository, CurrentUserService currentUserService, CategoryService categoryService) {
        this.budgetRepository = budgetRepository;
        this.currentUserService = currentUserService;
        this.categoryService = categoryService;
    }

    public Budget createBudget(BudgetRequest budget) {
        Budget created = new Budget();
        created.setAmount(budget.amount());
        created.setMonth(budget.month());
        created.setYear(budget.year());
        created.setUser(currentUserService.getCurrentUser());
        created.setCategory(budgetCategory(budget));
        return budgetRepository.save(created);
    }

    @Transactional(readOnly = true)
    public List<Budget> getAllBudgets() {
        return budgetRepository.findAllByUserId(currentUserService.getCurrentUser().getId());
    }

    @Transactional(readOnly = true)
    public Budget getBudgetById(Long id) {
        return budgetRepository.findByIdAndUserId(id, currentUserService.getCurrentUser().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Budget not found"));
    }

    public Budget updateBudget(Long id, BudgetRequest updatedBudget) {

        Budget existingBudget = getBudgetById(id);
        var category = budgetCategory(updatedBudget);

        existingBudget.setAmount(updatedBudget.amount());
        existingBudget.setMonth(updatedBudget.month());
        existingBudget.setYear(updatedBudget.year());
        existingBudget.setCategory(category);

        return budgetRepository.save(existingBudget);
    }

    public void deleteBudget(Long id) {
        Budget budget = getBudgetById(id);
        budgetRepository.delete(budget);
    }

    private Category budgetCategory(BudgetRequest request) {
        // Unlike transaction edits, budget edits must always select an active category.
        Category category = categoryService.getCategoryForWrite(request.category() == null ? null : request.category().id(), null);
        if (category.getType() != TransactionType.EXPENSE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Budgets require an active Expense category. Income categories cannot be used.");
        }
        return category;
    }
}
