package com.finsight_backend.controller;

import com.finsight_backend.entity.Category;
import com.finsight_backend.service.CategoryService;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import com.finsight_backend.dto.CategoryRequest;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @PostMapping
    public Category createCategory(@Valid @RequestBody CategoryRequest category) {
        return categoryService.createCategory(category);
    }

    @GetMapping
    public List<Category> getAllCategories(@RequestParam(defaultValue = "false") boolean includeArchived) {
        return categoryService.getAllCategories(includeArchived);
    }

    @PutMapping("/{id}")
    public Category updateCategory(@PathVariable Long id, @Valid @RequestBody CategoryRequest request) {
        return categoryService.updateCategory(id, request);
    }

    @PatchMapping("/{id}/archive")
    public Category archiveCategory(@PathVariable Long id) {
        return categoryService.archiveCategory(id);
    }
}
