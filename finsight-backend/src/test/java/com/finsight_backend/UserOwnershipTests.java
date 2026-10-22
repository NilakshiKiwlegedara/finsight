package com.finsight_backend;

import com.finsight_backend.entity.*;
import com.finsight_backend.enums.TransactionType;
import com.finsight_backend.repository.*;
import com.finsight_backend.service.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.web.FilterChainProxy;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = "spring.config.location=classpath:/application-test.properties")
class UserOwnershipTests {
    @Autowired WebApplicationContext context;
    @Autowired UserRepository users;
    @Autowired CategoryRepository categories;
    @Autowired TransactionRepository transactions;
    @Autowired BudgetRepository budgets;
    @Autowired JwtService jwt;
    @Autowired com.finsight_backend.service.DefaultCategoryService defaults;
    private MockMvc mvc;
    private User alice, bob;
    private Category aliceCategory, bobCategory, legacyCategory;
    private Transaction aliceTransaction, bobTransaction, legacyTransaction;
    private Budget aliceBudget, bobBudget, legacyBudget;
    private String aliceToken, bobToken;

    @BeforeEach
    void setUp() {
        budgets.deleteAll();
        transactions.deleteAll();
        categories.deleteAll();
        users.deleteAll();
        alice = user("alice@example.test");
        bob = user("bob@example.test");
        aliceCategory = category(alice, "Alice category");
        bobCategory = category(bob, "Bob category");
        legacyCategory = category(null, "Legacy category");
        aliceTransaction = transaction(alice, aliceCategory);
        bobTransaction = transaction(bob, bobCategory);
        legacyTransaction = transaction(null, legacyCategory);
        aliceBudget = budget(alice, aliceCategory);
        bobBudget = budget(bob, bobCategory);
        legacyBudget = budget(null, legacyCategory);
        aliceToken = "Bearer " + jwt.generateToken(alice.getEmail());
        bobToken = "Bearer " + jwt.generateToken(bob.getEmail());
        mvc = MockMvcBuilders.webAppContextSetup(context)
                .addFilters(context.getBean(FilterChainProxy.class)).build();
    }

    @Test
    void profileRequiresAuthenticationAndReturnsOnlySafeCurrentUserFields() throws Exception {
        mvc.perform(get("/api/profile")).andExpect(status().isUnauthorized());
        mvc.perform(put("/api/profile").contentType("application/json").content("{\"name\":\"Name\"}"))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/profile").header("Authorization", aliceToken))
                .andExpect(status().isOk()).andExpect(jsonPath("$.email").value(alice.getEmail()))
                .andExpect(jsonPath("$.name").value(alice.getName()))
                .andExpect(jsonPath("$.password").doesNotExist()).andExpect(jsonPath("$.id").doesNotExist());
        mvc.perform(get("/api/profile").header("Authorization", bobToken))
                .andExpect(status().isOk()).andExpect(jsonPath("$.email").value(bob.getEmail()));
    }

    @Test
    void profileUpdatesOnlyJwtUsersNameAndValidatesInput() throws Exception {
        String originalPassword = alice.getPassword();
        String bobName = bob.getName();
        mvc.perform(put("/api/profile").header("Authorization", aliceToken).contentType("application/json")
                        .content("{\"name\":\"  Alice Updated  \",\"id\":" + bob.getId()
                                + ",\"email\":\"changed@example.test\",\"password\":\"changed\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Alice Updated"))
                .andExpect(jsonPath("$.email").value(alice.getEmail()));
        User updated = users.findById(alice.getId()).orElseThrow();
        assertEquals(originalPassword, updated.getPassword());
        assertEquals(alice.getEmail(), updated.getEmail());
        assertEquals(bobName, users.findById(bob.getId()).orElseThrow().getName());
        mvc.perform(get("/api/profile").header("Authorization", aliceToken))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Alice Updated"));
        for (String body : new String[]{"{}", "{\"name\":null}", "{\"name\":\"   \"}", "{\"name\":\"" + "a".repeat(256) + "\"}"}) {
            mvc.perform(put("/api/profile").header("Authorization", aliceToken).contentType("application/json").content(body))
                    .andExpect(status().isBadRequest());
        }
        assertEquals("Alice Updated", users.findById(alice.getId()).orElseThrow().getName());
    }

    @Test
    void budgetsRequireActiveExpenseCategoriesOnCreateAndUpdateWithoutChangingHistory() throws Exception {
        Category income = category(alice, "Part-Time Business");
        income.setType(TransactionType.INCOME);
        income = categories.save(income);
        Category archived = category(alice, "Old expense");
        archived.setArchived(true);
        archived = categories.save(archived);
        Budget historicalIncome = budget(alice, income);
        Budget historicalArchived = budget(alice, archived);
        long count = budgets.count();
        for (Category invalid : new Category[]{income, archived}) {
            for (var request : new org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder[]{
                    post("/api/budgets"), put("/api/budgets/" + aliceBudget.getId())}) {
                mvc.perform(request.header("Authorization", aliceToken).contentType("application/json")
                                .content(budgetBody(invalid.getId())))
                        .andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").isString());
            }
        }
        for (Budget historical : new Budget[]{historicalIncome, historicalArchived}) {
            mvc.perform(get("/api/budgets/" + historical.getId()).header("Authorization", aliceToken))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.category.id").value(historical.getCategory().getId()));
            mvc.perform(put("/api/budgets/" + historical.getId()).header("Authorization", aliceToken)
                            .contentType("application/json").content(budgetBody(historical.getCategory().getId())))
                    .andExpect(status().isBadRequest());
            assertEquals(historical.getCategory().getId(), budgets.findById(historical.getId()).orElseThrow().getCategory().getId());
        }
        assertEquals(count, budgets.count());
        assertEquals(aliceCategory.getId(), budgets.findById(aliceBudget.getId()).orElseThrow().getCategory().getId());
        mvc.perform(post("/api/budgets").header("Authorization", aliceToken)
                        .contentType("application/json").content(budgetBody(aliceCategory.getId())))
                .andExpect(status().isOk());
        mvc.perform(put("/api/budgets/" + historicalIncome.getId()).header("Authorization", aliceToken)
                        .contentType("application/json").content(budgetBody(aliceCategory.getId())))
                .andExpect(status().isOk()).andExpect(jsonPath("$.category.type").value("EXPENSE"));
    }

    @Test
    void allSixDefaultsAreProtectedAndForeignCategoryWritesAreHidden() throws Exception {
        defaults.createForUser(alice);
        var protectedCategories = categories.findAllByUserId(alice.getId()).stream().filter(Category::isDefault).toList();
        assertEquals(6, protectedCategories.size());
        for (Category category : protectedCategories) {
            mvc.perform(put("/api/categories/" + category.getId()).header("Authorization", aliceToken)
                            .contentType("application/json").content("{\"name\":\"Changed\",\"type\":\"EXPENSE\"}"))
                    .andExpect(status().isForbidden());
            mvc.perform(patch("/api/categories/" + category.getId() + "/archive").header("Authorization", aliceToken))
                    .andExpect(status().isForbidden());
            mvc.perform(delete("/api/categories/" + category.getId()).header("Authorization", aliceToken))
                    .andExpect(status().isMethodNotAllowed());
            assertFalse(categories.findById(category.getId()).orElseThrow().isArchived());
        }
        for (Long id : new Long[]{bobCategory.getId(), legacyCategory.getId(), Long.MAX_VALUE}) {
            mvc.perform(put("/api/categories/" + id).header("Authorization", aliceToken)
                            .contentType("application/json").content("{\"name\":\"Changed\",\"type\":\"EXPENSE\"}"))
                    .andExpect(status().isNotFound());
            mvc.perform(patch("/api/categories/" + id + "/archive").header("Authorization", aliceToken))
                    .andExpect(status().isNotFound());
        }
    }

    @Test
    void archivingPreservesHistoryRejectsNewReferencesAndAllowsRetainingOldReferences() throws Exception {
        mvc.perform(patch("/api/categories/" + aliceCategory.getId() + "/archive").header("Authorization", aliceToken))
                .andExpect(status().isOk()).andExpect(jsonPath("$.archived").value(true));
        mvc.perform(get("/api/categories").header("Authorization", aliceToken))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/categories?includeArchived=true").header("Authorization", aliceToken))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].archived").value(true));
        for (String resource : new String[]{"transactions", "budgets"}) {
            String body = resource.equals("transactions") ? transactionBody(aliceCategory.getId()) : budgetBody(aliceCategory.getId());
            Long id = resource.equals("transactions") ? aliceTransaction.getId() : aliceBudget.getId();
            mvc.perform(post("/api/" + resource).header("Authorization", aliceToken).contentType("application/json").content(body))
                    .andExpect(status().isBadRequest());
            mvc.perform(get("/api/" + resource + "/" + id).header("Authorization", aliceToken))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.category.id").value(aliceCategory.getId()));
            var update = mvc.perform(put("/api/" + resource + "/" + id).header("Authorization", aliceToken).contentType("application/json").content(body));
            if (resource.equals("transactions")) update.andExpect(status().isOk()).andExpect(jsonPath("$.category.archived").value(true));
            else update.andExpect(status().isBadRequest());
        }
        Category second = category(alice, "Second");
        Transaction other = transaction(alice, second);
        Budget otherBudget = budget(alice, second);
        mvc.perform(put("/api/transactions/" + other.getId()).header("Authorization", aliceToken)
                        .contentType("application/json").content(transactionBody(aliceCategory.getId())))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/budgets/" + otherBudget.getId()).header("Authorization", aliceToken)
                        .contentType("application/json").content(budgetBody(aliceCategory.getId())))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/dashboard").header("Authorization", aliceToken)).andExpect(status().isOk())
                .andExpect(jsonPath("$.currentBalance").value(-35));
        mvc.perform(get("/api/analytics?months=12").header("Authorization", aliceToken)).andExpect(status().isOk());
        assertEquals(4, transactions.count());
        assertEquals(4, budgets.count());
    }

    @Test
    void customCategoryCanBeRenamedButReferencedTypeCannotChange() throws Exception {
        mvc.perform(put("/api/categories/" + aliceCategory.getId()).header("Authorization", aliceToken)
                        .contentType("application/json").content("{\"name\":\"  Groceries  \",\"type\":\"EXPENSE\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Groceries"));
        mvc.perform(put("/api/categories/" + aliceCategory.getId()).header("Authorization", aliceToken)
                        .contentType("application/json").content("{\"name\":\"Changed\",\"type\":\"INCOME\"}"))
                .andExpect(status().isConflict());
        Category unused = category(alice, "Unused");
        mvc.perform(put("/api/categories/" + unused.getId()).header("Authorization", aliceToken)
                        .contentType("application/json").content("{\"name\":\"Freelance\",\"type\":\"INCOME\",\"default\":true,\"archived\":true}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.type").value("INCOME"))
                .andExpect(jsonPath("$.default").value(false)).andExpect(jsonPath("$.archived").value(false));
        mvc.perform(put("/api/categories/" + unused.getId()).header("Authorization", aliceToken)
                        .contentType("application/json").content("{\"name\":\" \",\"type\":\"INCOME\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void mismatchedCategoryTypeIsRejectedWithoutChangingStoredTransaction() throws Exception {
        Category incomeCategory = category(alice, "Salary");
        incomeCategory.setType(TransactionType.INCOME);
        categories.save(incomeCategory);
        String expenseWithIncomeCategory = transactionBody(incomeCategory.getId());
        long count = transactions.count();
        mvc.perform(post("/api/transactions").header("Authorization", aliceToken)
                        .contentType("application/json").content(expenseWithIncomeCategory))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Category type must match transaction type"));
        mvc.perform(put("/api/transactions/" + aliceTransaction.getId()).header("Authorization", aliceToken)
                        .contentType("application/json").content(expenseWithIncomeCategory))
                .andExpect(status().isBadRequest());
        assertEquals(count, transactions.count());
        Transaction unchanged = transactions.findById(aliceTransaction.getId()).orElseThrow();
        assertEquals(aliceCategory.getId(), unchanged.getCategory().getId());
        assertEquals(TransactionType.EXPENSE, unchanged.getType());
        assertEquals(0, new BigDecimal("10").compareTo(unchanged.getAmount()));

        String incomeWithExpenseCategory = transactionBody(aliceCategory.getId()).replace("EXPENSE", "INCOME");
        mvc.perform(post("/api/transactions").header("Authorization", aliceToken)
                        .contentType("application/json").content(incomeWithExpenseCategory))
                .andExpect(status().isBadRequest());

        String validIncome = expenseWithIncomeCategory.replace("EXPENSE", "INCOME");
        mvc.perform(post("/api/transactions").header("Authorization", aliceToken)
                        .contentType("application/json").content(validIncome))
                .andExpect(status().isOk()).andExpect(jsonPath("$.type").value("INCOME"));
        mvc.perform(put("/api/transactions/" + aliceTransaction.getId()).header("Authorization", aliceToken)
                        .contentType("application/json").content(validIncome))
                .andExpect(status().isOk()).andExpect(jsonPath("$.type").value("INCOME"))
                .andExpect(jsonPath("$.category.id").value(incomeCategory.getId()));
    }

    @Test
    void listsOnlyIncludeCurrentUsersRecordsAndNeverLegacyRows() throws Exception {
        for (String token : new String[]{aliceToken, bobToken}) {
            boolean isAlice = token.equals(aliceToken);
            assertList("categories", token, isAlice ? aliceCategory.getId() : bobCategory.getId());
            assertList("transactions", token, isAlice ? aliceTransaction.getId() : bobTransaction.getId());
            assertList("budgets", token, isAlice ? aliceBudget.getId() : bobBudget.getId());
        }
        assertEquals(3, categories.count());
        assertEquals(3, transactions.count());
        assertEquals(3, budgets.count());
    }

    @Test
    void crossUserAndLegacyGetUpdateDeleteAreNotFound() throws Exception {
        for (Long id : new Long[]{bobTransaction.getId(), legacyTransaction.getId(), Long.MAX_VALUE}) {
            assertInaccessible("transactions", id, transactionBody(aliceCategory.getId()));
        }
        for (Long id : new Long[]{bobBudget.getId(), legacyBudget.getId(), Long.MAX_VALUE}) {
            assertInaccessible("budgets", id, budgetBody(aliceCategory.getId()));
        }
        assertEquals(3, transactions.count());
        assertEquals(3, budgets.count());
        assertEquals(0, transactions.findById(bobTransaction.getId()).orElseThrow()
                .getAmount().compareTo(new BigDecimal("10")));
        assertEquals(0, budgets.findById(bobBudget.getId()).orElseThrow()
                .getAmount().compareTo(new BigDecimal("10")));
    }

    @Test
    void foreignLegacyAndMissingCategoriesCannotBeUsedOnCreateOrUpdate() throws Exception {
        for (Long id : new Long[]{bobCategory.getId(), legacyCategory.getId(), Long.MAX_VALUE}) {
            for (String resource : new String[]{"transactions", "budgets"}) {
                String body = resource.equals("transactions") ? transactionBody(id) : budgetBody(id);
                Long ownedId = resource.equals("transactions") ? aliceTransaction.getId() : aliceBudget.getId();
                mvc.perform(post("/api/" + resource).header("Authorization", aliceToken)
                                .contentType("application/json").content(body)).andExpect(status().isNotFound());
                mvc.perform(put("/api/" + resource + "/" + ownedId).header("Authorization", aliceToken)
                                .contentType("application/json").content(body)).andExpect(status().isNotFound());
            }
        }
        assertEquals(3, transactions.count());
        assertEquals(3, budgets.count());
        assertEquals(aliceCategory.getId(), transactions.findById(aliceTransaction.getId()).orElseThrow().getCategory().getId());
        assertEquals(0, transactions.findById(aliceTransaction.getId()).orElseThrow().getAmount().compareTo(new BigDecimal("10")));
        assertEquals(0, budgets.findById(aliceBudget.getId()).orElseThrow().getAmount().compareTo(new BigDecimal("10")));
    }

    @Test
    void createIgnoresSuppliedOwnerAndIdAndDoesNotExposeUsersOrPasswords() throws Exception {
        String ownership = "\"id\":" + bobCategory.getId() + ",\"userId\":" + bob.getId()
                + ",\"user\":{\"id\":" + bob.getId() + ",\"password\":\"ignored\"},";
        String categoryBody = "{" + ownership + "\"name\":\"New\",\"type\":\"EXPENSE\"}";
        long createdCategory = create("categories", categoryBody);
        assertNotEquals(bobCategory.getId(), createdCategory);
        assertTrue(categories.findByIdAndUserId(createdCategory, alice.getId()).isPresent());
        assertEquals("Bob category", categories.findById(bobCategory.getId()).orElseThrow().getName());
        for (String resource : new String[]{"transactions", "budgets"}) {
            String body = resource.equals("transactions") ? transactionBody(aliceCategory.getId()) : budgetBody(aliceCategory.getId());
            Long victimId = resource.equals("transactions") ? bobTransaction.getId() : bobBudget.getId();
            body = "{\"id\":" + victimId + ",\"userId\":" + bob.getId()
                    + ",\"user\":{\"id\":" + bob.getId() + "}," + body.substring(1);
            long created = create(resource, body);
            assertNotEquals(victimId, created);
            assertTrue(resource.equals("transactions")
                    ? transactions.findByIdAndUserId(created, alice.getId()).isPresent()
                    : budgets.findByIdAndUserId(created, alice.getId()).isPresent());
        }
    }

    @Test
    void ownerCanGetUpdateAndDeleteWithoutTransferringOwnership() throws Exception {
        Category second = category(alice, "Second category");
        for (String resource : new String[]{"transactions", "budgets"}) {
            Long id = resource.equals("transactions") ? aliceTransaction.getId() : aliceBudget.getId();
            String body = resource.equals("transactions") ? transactionBody(second.getId()) : budgetBody(second.getId());
            body = "{\"user\":{\"id\":" + bob.getId() + "},\"userId\":" + bob.getId() + "," + body.substring(1);
            String url = "/api/" + resource + "/" + id;
            mvc.perform(get(url).header("Authorization", aliceToken)).andExpect(status().isOk());
            mvc.perform(put(url).header("Authorization", aliceToken).contentType("application/json").content(body))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.category.id").value(second.getId()))
                    .andExpect(jsonPath("$.user").doesNotExist()).andExpect(jsonPath("$.category.user").doesNotExist());
            mvc.perform(get(url).header("Authorization", bobToken)).andExpect(status().isNotFound());
            mvc.perform(delete(url).header("Authorization", aliceToken)).andExpect(status().isOk());
            mvc.perform(get(url).header("Authorization", aliceToken)).andExpect(status().isNotFound());
        }
    }

    @Test
    void missingCategoryIsBadRequestAndFinancialEndpointsRequireJwt() throws Exception {
        for (String resource : new String[]{"transactions", "budgets", "categories"}) {
            mvc.perform(get("/api/" + resource)).andExpect(status().isUnauthorized());
            mvc.perform(post("/api/" + resource).contentType("application/json").content("{}"))
                    .andExpect(status().isUnauthorized());
            if (!resource.equals("categories")) {
                for (String body : new String[]{"{}", "{\"category\":{}}"}) {
                    mvc.perform(post("/api/" + resource).header("Authorization", aliceToken)
                                    .contentType("application/json").content(body)).andExpect(status().isBadRequest());
                }
            }
        }
    }

    private void assertList(String resource, String token, Long expectedId) throws Exception {
        mvc.perform(get("/api/" + resource).header("Authorization", token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(expectedId))
                .andExpect(jsonPath("$[0].user").doesNotExist()).andExpect(jsonPath("$[0].password").doesNotExist());
    }

    private void assertInaccessible(String resource, Long id, String body) throws Exception {
        String url = "/api/" + resource + "/" + id;
        mvc.perform(get(url).header("Authorization", aliceToken)).andExpect(status().isNotFound());
        mvc.perform(put(url).header("Authorization", aliceToken).contentType("application/json").content(body))
                .andExpect(status().isNotFound());
        mvc.perform(delete(url).header("Authorization", aliceToken)).andExpect(status().isNotFound());
    }

    private long create(String resource, String body) throws Exception {
        String json = mvc.perform(post("/api/" + resource).header("Authorization", aliceToken)
                        .contentType("application/json").content(body))
                .andExpect(status().isOk()).andExpect(jsonPath("$.user").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist()).andExpect(jsonPath("$.category.user").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        return ((Number) com.jayway.jsonpath.JsonPath.read(json, "$.id")).longValue();
    }

    private String transactionBody(Long category) {
        return "{\"amount\":25,\"type\":\"EXPENSE\",\"date\":\"2026-09-24\",\"description\":\"Updated\",\"category\":{\"id\":" + category + "}}";
    }

    private String budgetBody(Long category) {
        return "{\"amount\":25,\"month\":9,\"year\":2026,\"category\":{\"id\":" + category + "}}";
    }

    private User user(String email) {
        User user = new User();
        user.setName(email);
        user.setEmail(email);
        user.setPassword("test-only-not-a-real-password");
        return users.save(user);
    }

    private Category category(User user, String name) {
        Category category = new Category();
        category.setName(name);
        category.setType(TransactionType.EXPENSE);
        category.setUser(user);
        return categories.save(category);
    }

    private Transaction transaction(User user, Category category) {
        Transaction transaction = new Transaction();
        transaction.setAmount(new BigDecimal("10"));
        transaction.setType(TransactionType.EXPENSE);
        transaction.setDate(LocalDate.of(2026, 9, 24));
        transaction.setCategory(category);
        transaction.setUser(user);
        return transactions.save(transaction);
    }

    private Budget budget(User user, Category category) {
        Budget budget = new Budget();
        budget.setAmount(new BigDecimal("10"));
        budget.setMonth(9);
        budget.setYear(2026);
        budget.setCategory(category);
        budget.setUser(user);
        return budgets.save(budget);
    }
}
